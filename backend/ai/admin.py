from django.contrib import admin
from .models import AIChatHistory


@admin.register(AIChatHistory)
class AIChatHistoryAdmin(admin.ModelAdmin):
    list_display = ['user', 'project', 'created_at']
    search_fields = ['query', 'response']
    list_filter = ['created_at']
