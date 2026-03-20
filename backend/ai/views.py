import datetime
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.conf import settings

from .models import AIChatHistory
from projects.models import Project, Task

try:
    import anthropic
    ANTHROPIC_AVAILABLE = True
except ImportError:
    ANTHROPIC_AVAILABLE = False


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        query = request.data.get('query', '').strip()
        project_id = request.data.get('project_id')

        if not query:
            return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)

        context_text = ''
        if project_id:
            try:
                project = Project.objects.get(id=project_id)
                tasks = Task.objects.filter(board__project=project).select_related('board', 'assigned_to')
                today = datetime.date.today()
                overdue = [t for t in tasks if t.due_date and t.due_date.date() < today
                           and t.board.name != 'Done']

                by_board = {}
                for t in tasks:
                    by_board[t.board.name] = by_board.get(t.board.name, 0) + 1

                context_text = (
                    f'Project: "{project.name}" (Status: {project.status}). '
                    f'Total tasks: {tasks.count()}. Overdue: {len(overdue)}. '
                    f'Board breakdown: {", ".join(f"{k}: {v}" for k,v in by_board.items())}. '
                    f'Recent tasks: {", ".join(f"\"{t.title}\" ({t.priority})" for t in tasks[:8])}.'
                )
            except Project.DoesNotExist:
                pass

        system_prompt = (
            'You are StriveSphere AI, an expert project management assistant. '
            'Help with task organization, deadline management, team productivity, '
            'priority suggestions, risk identification, and project insights. '
            'Keep responses concise, actionable, and friendly. '
            'Use bullet points when listing multiple items. '
            f'Current project context: {context_text or "No specific project selected."}'
        )

        response_text = ''
        api_key = getattr(settings, 'ANTHROPIC_API_KEY', '')

        if ANTHROPIC_AVAILABLE and api_key and api_key != 'your-anthropic-api-key-here':
            try:
                client = anthropic.Anthropic(api_key=api_key)
                message = client.messages.create(
                    model='claude-opus-4-5',
                    max_tokens=1024,
                    system=system_prompt,
                    messages=[{'role': 'user', 'content': query}]
                )
                response_text = message.content[0].text
            except Exception as e:
                response_text = f"AI service error: {str(e)}"
        else:
            response_text = (
                "AI assistant is not configured. Please set ANTHROPIC_API_KEY in settings.py. "
                "Once configured, I can help with task planning, deadline risks, "
                "priority suggestions, and project insights."
            )

        AIChatHistory.objects.create(
            user=request.user,
            project_id=project_id if project_id else None,
            query=query,
            response=response_text,
            context={'project_context': context_text},
        )

        return Response({'response': response_text})

    def get(self, request):
        project_id = request.query_params.get('project')
        history = AIChatHistory.objects.filter(user=request.user)
        if project_id:
            history = history.filter(project_id=project_id)
        data = [
            {
                'id': str(h.id),
                'query': h.query,
                'response': h.response,
                'created_at': h.created_at,
            }
            for h in history[:50]
        ]
        return Response(data)
