package com.smartcampus.hub.service;

import com.smartcampus.hub.dto.DepartmentRequest;
import com.smartcampus.hub.dto.DepartmentResponse;
import com.smartcampus.hub.entity.Department;
import com.smartcampus.hub.repository.DepartmentRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;

@Service
@Transactional(readOnly = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    public List<DepartmentResponse> findAll() {
        return departmentRepository.findAll().stream()
                .map(DepartmentResponse::from)
                .sorted((a, b) -> a.name().compareToIgnoreCase(b.name()))
                .toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String name = normalize(request.name());
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Department already exists: " + name);
        }
        return DepartmentResponse.from(departmentRepository.save(new Department(name)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void delete(Long id) {
        Department d = departmentRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Department not found: " + id));
        departmentRepository.delete(d);
    }

    private String normalize(String name) {
        String n = name == null ? "" : name.trim();
        if (n.isEmpty()) throw new IllegalArgumentException("Department name is required");
        return n;
    }
}
