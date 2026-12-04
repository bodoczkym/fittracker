package com.bodoczky.fittracker.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.util.Assert;

/**
 * HTTP Basic auth for the single operator (ADR-0001). One in-memory user, credentials
 * from APP_USERNAME / APP_PASSWORD env vars (BCrypt-encoded at startup). The API is
 * stateless, so CSRF is disabled.
 *
 * <p>Two profile-specific filter chains: on the default dev profile the Swagger UI and
 * H2 console are open for convenience; on the {@code docker} (Postgres) profile every
 * request requires auth except the health probe and the static frontend files.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String[] FRONTEND_PATHS = {
            "/", "/index.html", "/assets/**", "/icons/**", "/manifest.webmanifest", "/sw.js", "/workbox-*.js"
    };

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public UserDetailsService userDetailsService(
            PasswordEncoder passwordEncoder,
            @Value("${app.security.username}") String username,
            @Value("${app.security.password}") String password) {
        Assert.hasText(password, "APP_PASSWORD must not be blank");
        UserDetails user = User.withUsername(username)
                .password(passwordEncoder.encode(password))
                .roles("USER")
                .build();
        return new InMemoryUserDetailsManager(user);
    }

    /** Dev profile: open Swagger UI + H2 console, authenticate everything else. */
    @Bean
    @Profile("!docker")
    public SecurityFilterChain devSecurityFilterChain(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(auth -> auth
                        // CORS preflight carries no credentials — let it through.
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // Health probe for the host platform — must answer without credentials.
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, FRONTEND_PATHS).permitAll()
                        .requestMatchers(
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/h2-console/**")
                        .permitAll()
                        .anyRequest().authenticated())
                .csrf(csrf -> csrf.disable())
                // H2 console renders in a frame; allow same-origin framing for it.
                .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
                .httpBasic(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }

    /**
     * Docker/Postgres profile: every request requires authentication, except the health probe
     * the host platform (Fly.io) polls without credentials and the static frontend files.
     */
    @Bean
    @Profile("docker")
    public SecurityFilterChain dockerSecurityFilterChain(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, FRONTEND_PATHS).permitAll()
                        .anyRequest().authenticated())
                .csrf(csrf -> csrf.disable())
                .httpBasic(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }
}
