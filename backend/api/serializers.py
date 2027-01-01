from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from rest_framework import serializers

from .models import Profile


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    fullName = serializers.CharField(write_only=True, required=False, max_length=150)
    studentOrStaffId = serializers.CharField(write_only=True, required=False, max_length=30)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "fullName", "studentOrStaffId"]

    def validate(self, data):
        user = User(username=data.get("username"), email=data.get("email", ""))
        try:
            validate_password(data["password"], user)
        except ValidationError as error:
            raise serializers.ValidationError({"password": error.messages})
        return data

    @transaction.atomic
    def create(self, validated_data):
        full_name = validated_data.pop("fullName", "")
        student_id = validated_data.pop("studentOrStaffId", "")
        user = User.objects.create_user(first_name=full_name, **validated_data)
        Profile.objects.create(user=user, student_or_staff_id=student_id)
        return user


class UserSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source="first_name", read_only=True)
    studentOrStaffId = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "fullName", "studentOrStaffId", "is_staff"]

    def get_studentOrStaffId(self, user):
        profile = Profile.objects.filter(user=user).first()
        return profile.student_or_staff_id if profile else ""