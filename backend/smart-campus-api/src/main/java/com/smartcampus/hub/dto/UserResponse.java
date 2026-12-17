package com.smartcampus.hub.dto;

import com.smartcampus.hub.entity.User;
import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String role,
        String studentId,
        String department,
        boolean active,
        LocalDateTime createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.getStudentId(),
                user.getDepartment(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
