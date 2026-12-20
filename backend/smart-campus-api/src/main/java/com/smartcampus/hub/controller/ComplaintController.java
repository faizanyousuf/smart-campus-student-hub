package com.smartcampus.hub.controller;

import com.smartcampus.hub.dto.ComplaintAssignRequest;
import com.smartcampus.hub.dto.ComplaintRequest;
import com.smartcampus.hub.dto.ComplaintResponse;
import com.smartcampus.hub.dto.ComplaintStatusRequest;
import com.smartcampus.hub.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @GetMapping
    public List<ComplaintResponse> all(Authentication authentication) {
        return complaintService.findAllForPrincipal(authentication);
    }

    @GetMapping("/{id}")
    public ComplaintResponse one(@PathVariable Long id, Authentication authentication) {
        return complaintService.findById(id, authentication);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ComplaintResponse create(@AuthenticationPrincipal UserDetails userDetails,
                                    @Valid @RequestBody ComplaintRequest request) {
        return complaintService.create(userDetails.getUsername(), request);
    }

    @PatchMapping("/{id}/assign")
    public ComplaintResponse assign(@PathVariable Long id,
                                    @AuthenticationPrincipal UserDetails userDetails,
                                    @RequestBody(required = false) ComplaintAssignRequest request) {
        if (request == null || request.assigneeId() == null) {
            return complaintService.assign(id, userDetails.getUsername());
        }
        return complaintService.assignTo(id, request.assigneeId(), userDetails.getUsername());
    }

    @PatchMapping("/{id}/status")
    public ComplaintResponse updateStatus(@PathVariable Long id,
                                          @Valid @RequestBody ComplaintStatusRequest request,
                                          @AuthenticationPrincipal UserDetails userDetails) {
        return complaintService.updateStatus(id, request, userDetails.getUsername());
    }

    @PutMapping("/{id}")
    public ComplaintResponse update(@PathVariable Long id,
                                    @AuthenticationPrincipal UserDetails userDetails,
                                    @Valid @RequestBody ComplaintRequest request) {
        return complaintService.update(id, userDetails.getUsername(), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        complaintService.delete(id, userDetails.getUsername());
    }
}
