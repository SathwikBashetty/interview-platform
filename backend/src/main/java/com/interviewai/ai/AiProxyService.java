package com.interviewai.ai;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;
import java.time.Duration;
import java.util.Map;

/**
 * AiProxyService — communicates with the Python FastAPI AI service.
 * Spring Boot validates JWT; this service forwards requests to FastAPI.
 * Uses WebClient (reactive, non-blocking) with a 60s timeout for LLM calls.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AiProxyService {

    @Value("${ai.service.url:http://localhost:8000}")
    private String aiServiceUrl;

    private WebClient webClient() {
        return WebClient.builder()
                .baseUrl(aiServiceUrl)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    /**
     * POST to /rag/company — Generate company-specific interview via RAG.
     */
    public Map<?, ?> generateCompanyInterview(AiDTOs.CompanyInterviewRequest req) {
        log.info("Calling AI service: /rag/company for company={}", req.getCompany());
        return post("/rag/company", req);
    }

    /**
     * POST to /rag/dsa — Generate DSA interview questions via RAG.
     */
    public Map<?, ?> generateDsaInterview(AiDTOs.DsaInterviewRequest req) {
        log.info("Calling AI service: /rag/dsa for topics={}", req.getTopics());
        return post("/rag/dsa", req);
    }

    /**
     * POST to /rag/knowledge/evaluate — Knowledge-grounded answer evaluation.
     */
    public Map<?, ?> evaluateWithKnowledge(AiDTOs.KnowledgeEvalRequest req) {
        log.info("Calling AI service: /rag/knowledge/evaluate for topic={}", req.getTopic());
        return post("/rag/knowledge/evaluate", req);
    }

    /**
     * POST to /rag/knowledge/search — Search technical knowledge base.
     */
    public Map<?, ?> searchKnowledge(AiDTOs.KnowledgeSearchRequest req) {
        log.info("Calling AI service: /rag/knowledge/search for query={}", req.getQuery());
        return post("/rag/knowledge/search", req);
    }

    /**
     * GET /health — Check if AI service is running.
     */
    public Map<?, ?> checkHealth() {
        try {
            return webClient().get()
                    .uri("/health")
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception e) {
            log.warn("AI service health check failed: {}", e.getMessage());
            return Map.of("status", "unavailable", "error", e.getMessage());
        }
    }

    /**
     * Internal helper: POST to AI service and return response as Map.
     */
    private Map<?, ?> post(String path, Object requestBody) {
        try {
            return webClient()
                    .post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(120))  // LLM calls can take up to 2 min
                    .onErrorResume(WebClientResponseException.class, e -> {
                        log.error("AI service error {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
                        return Mono.error(new RuntimeException(
                                "AI service error " + e.getStatusCode() + ": " + e.getResponseBodyAsString()));
                    })
                    .block();
        } catch (Exception e) {
            log.error("Failed to call AI service at {}: {}", path, e.getMessage());
            throw new RuntimeException("AI service unavailable: " + e.getMessage());
        }
    }
}
