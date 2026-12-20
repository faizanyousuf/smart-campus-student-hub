package com.smartcampus.hub.dto;

import com.smartcampus.hub.entity.Notice;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record NoticeRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title must be 200 characters or fewer")
        String title,

        @NotBlank(message = "Body is required")
        String body,

        @NotNull(message = "Category is required")
        Notice.Category category,

        @Size(max = 100, message = "Department must be 100 characters or fewer")
        String department,

        boolean pinned
) {
}
