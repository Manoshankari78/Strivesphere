from rest_framework import serializers
from .models import Project, Board, Task, Comment, Notification, ActivityLog, Attachment
from accounts.serializers import UserSerializer


class AttachmentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None

    class Meta:
        model = Attachment
        fields = ['id', 'task', 'user', 'file', 'file_url', 'file_name', 'file_size', 'file_type', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at', 'user']


class CommentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'task', 'user', 'content', 'mentions', 'created_at']
        read_only_fields = ['id', 'created_at', 'user']


class TaskSerializer(serializers.ModelSerializer):
    assigned_to = UserSerializer(read_only=True)
    # accept UUID string or null for assignment
    assigned_to_id = serializers.CharField(
        write_only=True, required=False, allow_null=True, allow_blank=True
    )
    # board_id is both readable (so frontend knows which column) and writable (for move)
    board_id = serializers.UUIDField()
    project_id = serializers.SerializerMethodField()
    created_by = UserSerializer(read_only=True)
    comment_count = serializers.SerializerMethodField()
    attachment_count = serializers.SerializerMethodField()
    board_name = serializers.SerializerMethodField()

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_attachment_count(self, obj):
        return obj.attachments.count()

    def get_board_name(self, obj):
        return obj.board.name if obj.board else ''

    def get_project_id(self, obj):
        return str(obj.board.project_id) if obj.board else None

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'board_id', 'board_name', 'project_id',
            'assigned_to', 'assigned_to_id', 'created_by',
            'priority', 'due_date', 'labels', 'position',
            'comment_count', 'attachment_count',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by', 'project_id']

    def _resolve_assigned_to(self, assigned_to_id):
        """Return User instance or None from id string."""
        if not assigned_to_id:
            return None
        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            return User.objects.get(id=assigned_to_id)
        except (User.DoesNotExist, Exception):
            return None

    def create(self, validated_data):
        assigned_to_id = validated_data.pop('assigned_to_id', None)
        task = Task(**validated_data)
        task.assigned_to = self._resolve_assigned_to(assigned_to_id)
        task.save()
        return task

    def update(self, instance, validated_data):
        assigned_to_id = validated_data.pop('assigned_to_id', None)
        # Only update assignment if the key was explicitly sent
        if 'assigned_to_id' in self.initial_data:
            instance.assigned_to = self._resolve_assigned_to(assigned_to_id)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class BoardSerializer(serializers.ModelSerializer):
    tasks = TaskSerializer(many=True, read_only=True)

    class Meta:
        model = Board
        fields = ['id', 'name', 'position', 'tasks']
        read_only_fields = ['id']


class ProjectSerializer(serializers.ModelSerializer):
    boards = BoardSerializer(many=True, read_only=True)
    created_by = UserSerializer(read_only=True)
    progress = serializers.SerializerMethodField()
    task_stats = serializers.SerializerMethodField()

    def get_progress(self, obj):
        return obj.progress()

    def get_task_stats(self, obj):
        return obj.task_stats()

    class Meta:
        model = Project
        fields = [
            'id', 'name', 'description', 'status',
            'start_date', 'end_date', 'created_by',
            'boards', 'progress', 'task_stats', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'type', 'content', 'related_id', 'status', 'created_at']
        read_only_fields = ['id', 'created_at']


class ActivityLogSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = ActivityLog
        fields = ['id', 'project', 'user', 'action', 'created_at']
        read_only_fields = ['id', 'created_at']
