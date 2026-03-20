import re
import datetime
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import Project, Board, Task, Comment, Notification, ActivityLog, Attachment
from .serializers import (
    ProjectSerializer, BoardSerializer, TaskSerializer,
    CommentSerializer, NotificationSerializer,
    ActivityLogSerializer, AttachmentSerializer,
)

User = get_user_model()
DEFAULT_BOARDS = ['To Do', 'In Progress', 'Review', 'Done']


def parse_mentions(content):
    return re.findall(r'@(\w+)', content)


def notify_task_assigned(task, assigned_to, assigner):
    """Create DB notification + send email when a task is assigned."""
    if not assigned_to or assigned_to == assigner:
        return
    Notification.objects.create(
        user=assigned_to,
        type='task_assigned',
        content=f'{assigner.username} assigned you: "{task.title}" (Priority: {task.priority})',
        related_id=task.id,
    )
    # Send real email
    try:
        send_mail(
            subject=f'[StriveSphere] Task assigned to you: {task.title}',
            message=(
                f'Hi {assigned_to.username},\n\n'
                f'You have been assigned a new task by {assigner.username}:\n\n'
                f'  Task: {task.title}\n'
                f'  Priority: {task.priority}\n'
                f'  Due: {task.due_date or "Not set"}\n\n'
                f'Description:\n{task.description or "No description"}\n\n'
                f'Login to StriveSphere to view and manage this task.\n\n'
                f'-- StriveSphere Team'
            ),
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@strivesphere.com'),
            recipient_list=[assigned_to.email],
            fail_silently=True,
        )
    except Exception:
        pass  # Never block task creation due to email failure


# ── Projects ────────────────────────────────────────────────
class ProjectListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from accounts.models import TeamMember
        # Teams this user belongs to
        user_team_ids = TeamMember.objects.filter(
            user=request.user
        ).values_list('team_id', flat=True)

        # Projects where user is creator OR project's team includes this user
        projects = Project.objects.filter(
            Q(created_by=request.user) | Q(team_id__in=user_team_ids)
        ).distinct().select_related('created_by', 'team')

        serializer = ProjectSerializer(projects, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        serializer = ProjectSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            project = serializer.save(created_by=request.user)
            for i, name in enumerate(DEFAULT_BOARDS):
                Board.objects.create(project=project, name=name, position=i)
            ActivityLog.objects.create(
                project=project, user=request.user,
                action=f'created project "{project.name}"'
            )
            return Response(
                ProjectSerializer(project, context={'request': request}).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProjectDetail(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk, user):
        from accounts.models import TeamMember
        user_team_ids = TeamMember.objects.filter(
            user=user
        ).values_list('team_id', flat=True)
        try:
            return Project.objects.filter(
                Q(created_by=user) | Q(team_id__in=user_team_ids)
            ).get(pk=pk)
        except Project.DoesNotExist:
            return None

    def get(self, request, pk):
        project = self.get_object(pk, request.user)
        if not project:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(ProjectSerializer(project, context={'request': request}).data)

    def patch(self, request, pk):
        project = self.get_object(pk, request.user)
        if not project:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ProjectSerializer(project, data=request.data, partial=True,
                                       context={'request': request})
        if serializer.is_valid():
            serializer.save()
            ActivityLog.objects.create(
                project=project, user=request.user,
                action=f'updated project "{project.name}"'
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        project = self.get_object(pk, request.user)
        if not project:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if project.created_by != request.user:
            return Response({'error': 'Not authorized'}, status=status.HTTP_403_FORBIDDEN)
        project.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Boards ──────────────────────────────────────────────────
class BoardListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        boards = Board.objects.filter(project_id=pk).prefetch_related(
            'tasks__assigned_to',
            'tasks__created_by',
            'tasks__comments',
            'tasks__attachments',
        ).order_by('position')
        return Response(BoardSerializer(boards, many=True, context={'request': request}).data)

    def post(self, request, pk):
        try:
            project = Project.objects.get(id=pk)
            serializer = BoardSerializer(data=request.data)
            if serializer.is_valid():
                board = serializer.save(project=project)
                return Response(BoardSerializer(board).data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Project.DoesNotExist:
            return Response({'error': 'Project not found'}, status=status.HTTP_404_NOT_FOUND)


# ── Tasks ───────────────────────────────────────────────────
class TaskListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = TaskSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            task = serializer.save(created_by=request.user)
            ActivityLog.objects.create(
                project=task.board.project,
                user=request.user,
                action=f'created task "{task.title}"'
            )
            if task.assigned_to:
                notify_task_assigned(task, task.assigned_to, request.user)
            return Response(
                TaskSerializer(task, context={'request': request}).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TaskDetail(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, pk):
        try:
            return Task.objects.select_related(
                'board__project', 'assigned_to', 'created_by'
            ).get(pk=pk)
        except Task.DoesNotExist:
            return None

    def get(self, request, pk):
        task = self.get_object(pk)
        if not task:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(TaskSerializer(task, context={'request': request}).data)

    def patch(self, request, pk):
        task = self.get_object(pk)
        if not task:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)

        old_board    = task.board
        old_assignee = task.assigned_to
        serializer   = TaskSerializer(task, data=request.data, partial=True,
                                      context={'request': request})
        if serializer.is_valid():
            task = serializer.save()

            if old_board != task.board:
                ActivityLog.objects.create(
                    project=task.board.project, user=request.user,
                    action=f'moved "{task.title}" to {task.board.name}'
                )

            if task.assigned_to and task.assigned_to != old_assignee:
                notify_task_assigned(task, task.assigned_to, request.user)

            return Response(TaskSerializer(task, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        task = self.get_object(pk)
        if not task:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)
        project = task.board.project
        title   = task.title
        task.delete()
        ActivityLog.objects.create(
            project=project, user=request.user,
            action=f'deleted task "{title}"'
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Comments ────────────────────────────────────────────────
class CommentListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, task_id):
        comments = Comment.objects.filter(
            task_id=task_id
        ).select_related('user').order_by('created_at')
        return Response(CommentSerializer(comments, many=True).data)

    def post(self, request, task_id):
        try:
            task    = Task.objects.select_related('board__project').get(id=task_id)
            content = request.data.get('content', '').strip()
            if not content:
                return Response({'error': 'Content required'}, status=status.HTTP_400_BAD_REQUEST)

            mentioned_usernames = parse_mentions(content)
            mentioned_ids       = []

            for username in mentioned_usernames:
                try:
                    m_user = User.objects.get(username=username)
                    mentioned_ids.append(str(m_user.id))
                    if m_user != request.user:
                        Notification.objects.create(
                            user=m_user, type='mentioned',
                            content=f'{request.user.username} mentioned you in "{task.title}"',
                            related_id=task.id,
                        )
                        # Email for mention
                        send_mail(
                            subject=f'[StriveSphere] You were mentioned in "{task.title}"',
                            message=(
                                f'Hi {m_user.username},\n\n'
                                f'{request.user.username} mentioned you in a comment on task "{task.title}":\n\n'
                                f'"{content}"\n\n'
                                f'Login to StriveSphere to reply.\n\n-- StriveSphere Team'
                            ),
                            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@strivesphere.com'),
                            recipient_list=[m_user.email],
                            fail_silently=True,
                        )
                except User.DoesNotExist:
                    continue

            comment = Comment.objects.create(
                task=task, user=request.user,
                content=content, mentions=mentioned_ids
            )
            ActivityLog.objects.create(
                project=task.board.project, user=request.user,
                action=f'commented on "{task.title}"'
            )
            return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)
        except Task.DoesNotExist:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)


# ── Notifications ────────────────────────────────────────────
class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        notifs = Notification.objects.filter(user=request.user).order_by('-created_at')[:50]
        return Response(NotificationSerializer(notifs, many=True).data)


class NotificationDetail(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, user=request.user)
            notif.status = 'read'
            notif.save()
            return Response(NotificationSerializer(notif).data)
        except Notification.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, pk):
        try:
            Notification.objects.get(pk=pk, user=request.user).delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Notification.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


class MarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        count = Notification.objects.filter(
            user=request.user, status='unread'
        ).update(status='read')
        return Response({'message': f'{count} notifications marked read'})


class UnreadCountView(APIView):
    """Lightweight endpoint for polling unread notification count."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            user=request.user, status='unread'
        ).count()
        return Response({'unread_count': count})


# ── Activity Log ─────────────────────────────────────────────
class ActivityLogView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        logs = ActivityLog.objects.filter(
            project_id=pk
        ).select_related('user').order_by('-created_at')[:50]
        return Response(ActivityLogSerializer(logs, many=True).data)


# ── Attachments ──────────────────────────────────────────────
class AttachmentListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, task_id):
        atts = Attachment.objects.filter(task_id=task_id).select_related('user')
        return Response(AttachmentSerializer(atts, many=True, context={'request': request}).data)

    def post(self, request, task_id):
        try:
            task     = Task.objects.get(id=task_id)
            file_obj = request.FILES.get('file')
            if not file_obj:
                return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
            attachment = Attachment.objects.create(
                task=task, user=request.user,
                file=file_obj,
                file_name=file_obj.name,
                file_size=file_obj.size,
                file_type=file_obj.content_type,
            )
            return Response(
                AttachmentSerializer(attachment, context={'request': request}).data,
                status=status.HTTP_201_CREATED
            )
        except Task.DoesNotExist:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)


class AttachmentDelete(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            att = Attachment.objects.get(pk=pk, user=request.user)
            att.file.delete(save=False)
            att.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Attachment.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


# ── Analytics ────────────────────────────────────────────────
class ProjectAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            project = Project.objects.get(pk=pk)
            tasks   = Task.objects.filter(board__project=project).select_related('board', 'assigned_to')
            today   = datetime.date.today()

            by_assignee = {}
            for t in tasks:
                if t.assigned_to:
                    name = t.assigned_to.username
                    by_assignee[name] = by_assignee.get(name, 0) + 1

            return Response({
                'total_tasks':  tasks.count(),
                'progress':     project.progress(),
                'task_stats':   project.task_stats(),
                'by_priority': {
                    p: tasks.filter(priority=p).count()
                    for p in ['low', 'medium', 'high', 'critical']
                },
                'by_board': [
                    {'name': b.name, 'count': b.tasks.count()}
                    for b in project.boards.all()
                ],
                'by_assignee':          by_assignee,
                'overdue_count':        tasks.filter(
                    due_date__date__lt=today
                ).exclude(board__name='Done').count(),
                'completed_this_week':  tasks.filter(
                    board__name='Done',
                    updated_at__date__gte=today - datetime.timedelta(days=7),
                ).count(),
            })
        except Project.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
