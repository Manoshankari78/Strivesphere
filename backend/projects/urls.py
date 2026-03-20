from django.urls import path
from .views import (
    ProjectListCreate, ProjectDetail,
    BoardListCreate,
    TaskListCreate, TaskDetail,
    CommentListCreate,
    NotificationListView, NotificationDetail, MarkAllReadView, UnreadCountView,
    ActivityLogView,
    AttachmentListCreate, AttachmentDelete,
    ProjectAnalyticsView,
)

urlpatterns = [
    # Projects
    path('projects/', ProjectListCreate.as_view(), name='project-list'),
    path('projects/<uuid:pk>/', ProjectDetail.as_view(), name='project-detail'),
    path('projects/<uuid:pk>/analytics/', ProjectAnalyticsView.as_view(), name='project-analytics'),
    path('projects/<uuid:pk>/activity/', ActivityLogView.as_view(), name='project-activity'),
    path('projects/<uuid:pk>/boards/', BoardListCreate.as_view(), name='board-list'),

    # Tasks
    path('tasks/', TaskListCreate.as_view(), name='task-create'),
    path('tasks/<uuid:pk>/', TaskDetail.as_view(), name='task-detail'),
    path('tasks/<uuid:task_id>/comments/', CommentListCreate.as_view(), name='comment-list'),
    path('tasks/<uuid:task_id>/attachments/', AttachmentListCreate.as_view(), name='attachment-list'),

    # Attachments
    path('attachments/<uuid:pk>/', AttachmentDelete.as_view(), name='attachment-delete'),

    # Notifications
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/mark-all-read/', MarkAllReadView.as_view(), name='mark-all-read'),
    path('notifications/unread-count/', UnreadCountView.as_view(), name='unread-count'),
    path('notifications/<uuid:pk>/', NotificationDetail.as_view(), name='notification-detail'),
]
