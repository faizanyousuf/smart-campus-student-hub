package com.smartcampus.hub.dto;

import com.smartcampus.hub.entity.User;
import jakarta.validation.constraints.NotNull;

public record UserRoleRequest(@NotNull(message = "Role is required") User.Role role) {
}
