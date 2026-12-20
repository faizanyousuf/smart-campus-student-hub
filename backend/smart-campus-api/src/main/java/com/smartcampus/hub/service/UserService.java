package com.smartcampus.hub.service;

import com.smartcampus.hub.dto.UserDepartmentRequest;
import com.smartcampus.hub.dto.UserResponse;
import com.smartcampus.hub.dto.UserRoleRequest;
import com.smartcampus.hub.entity.User;
import com.smartcampus.hub.repository.ClaimRepository;
import com.smartcampus.hub.repository.ComplaintRepository;
import com.smartcampus.hub.repository.LostItemRepository;
import com.smartcampus.hub.repository.NoticeRepository;
import com.smartcampus.hub.repository.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final NoticeRepository noticeRepository;
    private final ComplaintRepository complaintRepository;
    private final LostItemRepository lostItemRepository;
    private final ClaimRepository claimRepository;

    public UserService(UserRepository userRepository,
                       NoticeRepository noticeRepository,
                       ComplaintRepository complaintRepository,
                       LostItemRepository lostItemRepository,
                       ClaimRepository claimRepository) {
        this.userRepository = userRepository;
        this.noticeRepository = noticeRepository;
        this.complaintRepository = complaintRepository;
        this.lostItemRepository = lostItemRepository;
        this.claimRepository = claimRepository;
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> findAll() {
        return userRepository.findAll().stream()
                .map(UserResponse::from)
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UserResponse updateRole(Long id, UserRoleRequest request, String currentEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + id));

        if (user.getEmail().equalsIgnoreCase(currentEmail)) {
            throw new IllegalArgumentException("You cannot change your own role.");
        }

        user.setRole(request.role());
        return UserResponse.from(userRepository.save(user));
    }

    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    @Transactional
    public UserResponse updateDepartment(Long id, UserDepartmentRequest request, String currentEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + id));

        // staff can only set their own department; admin can set any user's
        if (!user.getEmail().equalsIgnoreCase(currentEmail)) {
            User current = userRepository.findByEmail(currentEmail)
                    .orElseThrow(() -> new NoSuchElementException("User not found: " + currentEmail));
            if (current.getRole() != User.Role.ADMIN) {
                throw new IllegalArgumentException("You can only update your own department.");
            }
        }

        String dept = request.department();
        if (dept != null) {
            dept = dept.trim();
            if (dept.isEmpty()) dept = null;
        }
        if (dept != null && dept.length() > 100) {
            throw new IllegalArgumentException("Department must be 100 characters or fewer.");
        }
        user.setDepartment(dept);
        return UserResponse.from(userRepository.save(user));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void delete(Long id, String currentEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found: " + id));

        if (user.getEmail().equalsIgnoreCase(currentEmail)) {
            throw new IllegalArgumentException("You cannot delete your own account.");
        }

        // Detach nullable references so delete can succeed when possible.
        complaintRepository.findAll().stream()
                .filter(c -> c.getAssignedTo() != null && c.getAssignedTo().getId().equals(user.getId()))
                .forEach(c -> { c.setAssignedTo(null); complaintRepository.save(c); });
        claimRepository.findAll().stream()
                .filter(c -> c.getHandledBy() != null && c.getHandledBy().getId().equals(user.getId()))
                .forEach(c -> { c.setHandledBy(null); claimRepository.save(c); });

        boolean hasOwnedRecords =
                noticeRepository.findAll().stream().anyMatch(n -> n.getPostedBy().getId().equals(user.getId()))
                || complaintRepository.findAll().stream().anyMatch(c -> c.getCreatedBy().getId().equals(user.getId()))
                || lostItemRepository.findAll().stream().anyMatch(i -> i.getCreatedBy().getId().equals(user.getId()))
                || claimRepository.findAll().stream().anyMatch(c -> c.getClaimedBy().getId().equals(user.getId()));

        if (hasOwnedRecords) {
            throw new IllegalArgumentException("Cannot delete this user because they have existing records (notices, complaints, items, or claims). Reassign/remove those records first.");
        }

        userRepository.delete(user);
    }
}
