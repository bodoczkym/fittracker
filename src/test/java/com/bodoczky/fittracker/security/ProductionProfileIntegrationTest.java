package com.bodoczky.fittracker.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "APP_USERNAME=operator",
        "APP_PASSWORD=secret",
        "spring.datasource.url=jdbc:h2:mem:production;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect"
})
@AutoConfigureMockMvc
@ActiveProfiles("docker")
class ProductionProfileIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void defaultCredentials_areRejected() throws Exception {
        mockMvc.perform(get("/api/v1/cycles").with(httpBasic("admin", "admin")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void frontendFiles_areReachableWithoutCredentials() throws Exception {
        mockMvc.perform(get("/assets/missing.js"))
                .andExpect(status().isNotFound());
    }

    @Test
    void apiDocs_requireCredentials() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sameOriginWrite_behindTlsProxy_isNotTreatedAsCors() throws Exception {
        mockMvc.perform(post("/api/v1/exercises")
                        .with(httpBasic("operator", "secret"))
                        .header("Host", "app.example.com")
                        .header("X-Forwarded-Host", "app.example.com")
                        .header("X-Forwarded-Proto", "https")
                        .header("Origin", "https://app.example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Front Squat\",\"category\":\"SQUAT\"}"))
                .andExpect(status().isCreated());
    }
}
