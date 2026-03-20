from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Team, TeamMember, TeamInvitation


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['username', 'email', 'role', 'is_active', 'created_at']
    list_filter  = ['role', 'is_active']
    fieldsets    = UserAdmin.fieldsets + (
        ('StriveSphere', {'fields': ('role', 'avatar', 'avatar_url')}),
    )


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ['name', 'created_by', 'created_at']


@admin.register(TeamMember)
class TeamMemberAdmin(admin.ModelAdmin):
    list_display = ['team', 'user', 'role', 'joined_at']


@admin.register(TeamInvitation)
class TeamInvitationAdmin(admin.ModelAdmin):
    list_display  = ['team', 'invited_user', 'invited_by', 'role', 'status', 'created_at']
    list_filter   = ['status']
    search_fields = ['invited_user__username', 'team__name']
