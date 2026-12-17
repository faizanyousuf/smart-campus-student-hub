package com.smartcampus.hub.controller;

import com.smartcampus.hub.dto.UserResponse;
import com.smartcampus.hub.dto.UserRoleRequest;
import com.smartcampus.hub.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> all() {
        return userService.findAll();
    }

    @PatchMapping("/{id}/role")
    public UserResponse updateRole(@PathVariable Long id,
                                   @Valid @RequestBody UserRoleRequest request,
                                   @AuthenticationPrincipal UserDetails userDetails) {
        return userService.updateRole(id, request, userDetails.getUsername());
    }
}
