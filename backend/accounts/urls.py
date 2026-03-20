from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    RegisterView, ProfileView, UsersListView,
    TeamListCreate, TeamDetailView,
    InviteMemberView, RemoveMemberView,
    MyInvitationsView, RespondInvitationView,
    TeamInvitationsListView,
)

urlpatterns = [
    # Auth
    path('token/',          TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/',  TokenRefreshView.as_view(),    name='token_refresh'),
    path('auth/register/',  RegisterView.as_view(),        name='register'),
    path('auth/profile/',   ProfileView.as_view(),         name='profile'),
    path('users/',          UsersListView.as_view(),       name='users-list'),

    # Teams
    path('teams/',                          TeamListCreate.as_view(),       name='team-list'),
    path('teams/<uuid:team_id>/',           TeamDetailView.as_view(),       name='team-detail'),
    path('teams/<uuid:team_id>/invite/',    InviteMemberView.as_view(),     name='team-invite'),
    path('teams/<uuid:team_id>/invitations/', TeamInvitationsListView.as_view(), name='team-invitations'),
    path('teams/<uuid:team_id>/members/<uuid:user_id>/', RemoveMemberView.as_view(), name='team-remove-member'),

    # My invitations (current user's inbox)
    path('invitations/',                              MyInvitationsView.as_view(),    name='my-invitations'),
    path('invitations/<uuid:invitation_id>/respond/', RespondInvitationView.as_view(), name='respond-invitation'),
]
