from rest_framework import serializers
from .models import User, Team, TeamMember, TeamInvitation


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'role', 'first_name', 'last_name']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'avatar_url', 'avatar',
                  'role', 'first_name', 'last_name', 'created_at']
        read_only_fields = ['id', 'created_at']


class TeamMemberSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = TeamMember
        fields = ['id', 'user', 'role', 'joined_at']


class TeamSerializer(serializers.ModelSerializer):
    members = TeamMemberSerializer(many=True, read_only=True)
    created_by = UserSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()

    def get_member_count(self, obj):
        return obj.members.count()

    class Meta:
        model = Team
        fields = ['id', 'name', 'description', 'created_by',
                  'members', 'member_count', 'created_at']
        read_only_fields = ['id', 'created_at', 'created_by']


class TeamInvitationSerializer(serializers.ModelSerializer):
    team = TeamSerializer(read_only=True)
    invited_user = UserSerializer(read_only=True)
    invited_by = UserSerializer(read_only=True)

    class Meta:
        model = TeamInvitation
        fields = ['id', 'team', 'invited_user', 'invited_by',
                  'role', 'status', 'message', 'created_at', 'responded_at']
        read_only_fields = ['id', 'created_at', 'responded_at',
                            'team', 'invited_user', 'invited_by', 'status']
