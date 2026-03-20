import django.utils.timezone as timezone
from django.core.mail import send_mail
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import status
from django.contrib.auth import get_user_model

from .models import Team, TeamMember, TeamInvitation
from .serializers import (
    RegisterSerializer, UserSerializer,
    TeamSerializer, TeamMemberSerializer, TeamInvitationSerializer,
)
from projects.models import Notification

User = get_user_model()


# ── Helper ────────────────────────────────────────────────────
def send_invitation_email(invitation):
    """Send invitation email to the invited user."""
    invited = invitation.invited_user
    inviter = invitation.invited_by
    team    = invitation.team
    try:
        send_mail(
            subject=f'[StriveSphere] {inviter.username} invited you to join "{team.name}"',
            message=(
                f'Hi {invited.username},\n\n'
                f'{inviter.username} has invited you to join the team "{team.name}" on StriveSphere.\n\n'
                f'Role: {invitation.role}\n'
                f'{f"Message: {invitation.message}" if invitation.message else ""}\n\n'
                f'To accept or decline this invitation:\n'
                f'1. Log in to StriveSphere\n'
                f'2. Go to your Dashboard\n'
                f'3. Look for pending invitations at the top of the page\n\n'
                f'This invitation will remain pending until you respond.\n\n'
                f'-- StriveSphere Team'
            ),
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@strivesphere.com'),
            recipient_list=[invited.email],
            fail_silently=True,
        )
    except Exception:
        pass


# ── Auth ──────────────────────────────────────────────────────
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UsersListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        users = User.objects.all().order_by('username')
        return Response(UserSerializer(users, many=True).data)


# ── Teams ─────────────────────────────────────────────────────
class TeamListCreate(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        memberships = TeamMember.objects.filter(
            user=request.user
        ).select_related('team')
        teams = [m.team for m in memberships]
        return Response(TeamSerializer(teams, many=True).data)

    def post(self, request):
        serializer = TeamSerializer(data=request.data)
        if serializer.is_valid():
            team = serializer.save(created_by=request.user)
            TeamMember.objects.create(team=team, user=request.user, role='owner')
            return Response(TeamSerializer(team).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TeamDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, team_id):
        try:
            team = Team.objects.get(id=team_id)
            return Response(TeamSerializer(team).data)
        except Team.DoesNotExist:
            return Response({'error': 'Team not found'}, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, team_id):
        try:
            team = Team.objects.get(id=team_id, created_by=request.user)
            team.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Team.DoesNotExist:
            return Response({'error': 'Not found or not authorized'}, status=status.HTTP_404_NOT_FOUND)


# ── Send Invitation (no longer directly adds to team) ─────────
class InviteMemberView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, team_id):
        identifier = (request.data.get('email') or
                      request.data.get('username', '')).strip()
        role    = request.data.get('role', 'member')
        message = request.data.get('message', '').strip()

        if not identifier:
            return Response(
                {'error': 'Please provide a username or email.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            team = Team.objects.get(id=team_id)
        except Team.DoesNotExist:
            return Response({'error': 'Team not found'}, status=status.HTTP_404_NOT_FOUND)

        # Find invited user
        invited_user = (
            User.objects.filter(email=identifier).first() or
            User.objects.filter(username=identifier).first()
        )
        if not invited_user:
            return Response({'error': 'No user found with that username or email.'},
                            status=status.HTTP_404_NOT_FOUND)

        # Already a member?
        if TeamMember.objects.filter(team=team, user=invited_user).exists():
            return Response({'error': f'{invited_user.username} is already a member of this team.'},
                            status=status.HTTP_400_BAD_REQUEST)

        # Already has a pending invite?
        existing = TeamInvitation.objects.filter(
            team=team, invited_user=invited_user, status='pending'
        ).first()
        if existing:
            return Response({'error': f'A pending invitation already exists for {invited_user.username}.'},
                            status=status.HTTP_400_BAD_REQUEST)

        # Can't invite yourself
        if invited_user == request.user:
            return Response({'error': 'You cannot invite yourself.'},
                            status=status.HTTP_400_BAD_REQUEST)

        # Create invitation (NOT a TeamMember yet)
        invitation = TeamInvitation.objects.create(
            team=team,
            invited_user=invited_user,
            invited_by=request.user,
            role=role,
            message=message,
        )

        # In-app notification
        Notification.objects.create(
            user=invited_user,
            type='project_update',
            content=(
                f'{request.user.username} invited you to join team '
                f'"{team.name}" as {role}.'
            ),
            related_id=invitation.id,
        )

        # Email notification
        send_invitation_email(invitation)

        return Response(
            {
                'message': f'Invitation sent to {invited_user.username}. '
                           f'They will appear as a member once they accept.',
                'invitation': TeamInvitationSerializer(invitation).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ── List/manage invitations for the current user ──────────────
class MyInvitationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Return all pending invitations addressed to the current user."""
        invitations = TeamInvitation.objects.filter(
            invited_user=request.user, status='pending'
        ).select_related('team', 'invited_by', 'team__created_by')
        return Response(TeamInvitationSerializer(invitations, many=True).data)


class RespondInvitationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, invitation_id):
        """Accept or decline an invitation."""
        action = request.data.get('action', '').lower()  # 'accept' or 'decline'
        if action not in ('accept', 'decline'):
            return Response(
                {'error': 'action must be "accept" or "decline".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            invitation = TeamInvitation.objects.get(
                id=invitation_id,
                invited_user=request.user,
                status='pending',
            )
        except TeamInvitation.DoesNotExist:
            return Response(
                {'error': 'Invitation not found or already responded.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if action == 'accept':
            # Guard: might already be a member (edge case)
            if not TeamMember.objects.filter(
                team=invitation.team, user=request.user
            ).exists():
                TeamMember.objects.create(
                    team=invitation.team,
                    user=request.user,
                    role=invitation.role,
                )

            invitation.status = 'accepted'
            invitation.responded_at = timezone.now()
            invitation.save()

            # Notify the inviter
            Notification.objects.create(
                user=invitation.invited_by,
                type='project_update',
                content=(
                    f'{request.user.username} accepted your invitation to '
                    f'join "{invitation.team.name}".'
                ),
            )
            # Confirmation email to the new member
            try:
                send_mail(
                    subject=f'[StriveSphere] You joined "{invitation.team.name}"',
                    message=(
                        f'Hi {request.user.username},\n\n'
                        f'You have successfully joined the team '
                        f'"{invitation.team.name}" as {invitation.role}.\n\n'
                        f'You can now access all projects shared with this team.\n\n'
                        f'-- StriveSphere Team'
                    ),
                    from_email=getattr(settings, 'DEFAULT_FROM_EMAIL',
                                       'noreply@strivesphere.com'),
                    recipient_list=[request.user.email],
                    fail_silently=True,
                )
            except Exception:
                pass

            return Response({
                'message': f'You have joined "{invitation.team.name}"!',
                'invitation': TeamInvitationSerializer(invitation).data,
            })

        else:  # decline
            invitation.status = 'declined'
            invitation.responded_at = timezone.now()
            invitation.save()

            # Notify the inviter
            Notification.objects.create(
                user=invitation.invited_by,
                type='project_update',
                content=(
                    f'{request.user.username} declined the invitation to '
                    f'join "{invitation.team.name}".'
                ),
            )

            return Response({
                'message': f'Invitation to "{invitation.team.name}" declined.',
                'invitation': TeamInvitationSerializer(invitation).data,
            })


# ── Sent invitations (for team admins to track) ───────────────
class TeamInvitationsListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, team_id):
        """Return all invitations for a specific team (owner/admin view)."""
        invitations = TeamInvitation.objects.filter(
            team_id=team_id
        ).select_related('invited_user', 'invited_by')
        return Response(TeamInvitationSerializer(invitations, many=True).data)

    def delete(self, request, team_id):
        """Cancel/revoke a pending invitation."""
        invitation_id = request.data.get('invitation_id')
        try:
            inv = TeamInvitation.objects.get(
                id=invitation_id, team_id=team_id,
                invited_by=request.user, status='pending'
            )
            inv.delete()
            return Response({'message': 'Invitation revoked.'})
        except TeamInvitation.DoesNotExist:
            return Response({'error': 'Invitation not found.'}, status=status.HTTP_404_NOT_FOUND)


# ── Remove member ─────────────────────────────────────────────
class RemoveMemberView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, team_id, user_id):
        try:
            member = TeamMember.objects.get(team_id=team_id, user_id=user_id)
            member.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except TeamMember.DoesNotExist:
            return Response({'error': 'Member not found'}, status=status.HTTP_404_NOT_FOUND)
