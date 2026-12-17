package com.smartcampus.hub.config;

import com.smartcampus.hub.entity.User;
import com.smartcampus.hub.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrap {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    @Bean
    CommandLineRunner bootstrapAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin-email:}") String email,
            @Value("${app.bootstrap.admin-password:}") String password,
            @Value("${app.bootstrap.admin-full-name:Campus Admin}") String fullName) {
        return args -> {
            if (email == null || email.isBlank() || password == null || password.isBlank()) {
                return; // No bootstrap requested.
            }
            if (password.length() < 8) {
                throw new IllegalStateException("APP_BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters.");
            }
            if (userRepository.existsByEmail(email)) {
                log.info("Bootstrap admin already exists: {}", email);
                return;
            }
            User admin = new User(fullName.trim(), email.trim().toLowerCase(),
                    passwordEncoder.encode(password), User.Role.ADMIN);
            userRepository.save(admin);
            log.info("Bootstrap admin created: {}", email);
        };
    }
}
