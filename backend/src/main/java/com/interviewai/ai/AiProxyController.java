package com.interviewai.ai;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

/**
 * AiProxyController — Gateway for all AI features.
 *
 * ✅ JWT authentication is enforced by SecurityConfig (all /api/** routes require auth).
 * ✅ This controller validates the user is authenticated, then forwards to the Python AI service.
 * ✅ All existing APIs remain completely untouched.
 *
 * Endpoints:
 *   POST /api/ai/company-interview    → Company-specific RAG interview
 *   POST /api/ai/dsa-interview        → DSA RAG interview
 *   POST /api/ai/knowledge/evaluate   → Knowledge-grounded evaluation
 *   POST /api/ai/knowledge/search     → Technical KB search
 *   GET  /api/ai/health               → AI service health check
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiProxyController {

    private final AiProxyService aiProxyService;

    // ── Company Interview ──

    @PostMapping("/company-interview")
    public ResponseEntity<?> companyInterview(
            @RequestBody AiDTOs.CompanyInterviewRequest req,
            Authentication auth) {
        try {
            log.info("Company interview requested by {} for {}", auth.getName(), req.getCompany());
            // Validate company name for safety
            if (req.getCompany() == null || req.getCompany().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Company name is required"));
            }
            if (req.getCount() < 5 || req.getCount() > 20) {
                req.setCount(10);
            }
            Map<?, ?> result = aiProxyService.generateCompanyInterview(req);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Company interview generation failed for user {}: {}", auth.getName(), e.getMessage());
            return ResponseEntity.status(503).body(Map.of(
                    "error", "AI service is temporarily unavailable. Please try again.",
                    "details", e.getMessage()
            ));
        }
    }

    // ── DSA Interview ──

    @PostMapping("/dsa-interview")
    public ResponseEntity<?> dsaInterview(
            @RequestBody AiDTOs.DsaInterviewRequest req,
            Authentication auth) {
        try {
            log.info("DSA interview requested by {} for topics={}", auth.getName(), req.getTopics());
            if (req.getTopics() == null || req.getTopics().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "At least one topic is required"));
            }
            Map<?, ?> result = aiProxyService.generateDsaInterview(req);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("DSA interview generation failed: {}", e.getMessage());
            return ResponseEntity.status(503).body(Map.of(
                    "error", "AI service is temporarily unavailable. Please try again.",
                    "details", e.getMessage()
            ));
        }
    }

    // ── Knowledge Grounded Evaluation ──

    @PostMapping("/knowledge/evaluate")
    public ResponseEntity<?> evaluateWithKnowledge(
            @RequestBody AiDTOs.KnowledgeEvalRequest req,
            Authentication auth) {
        try {
            log.info("Knowledge eval requested by {} for topic={}", auth.getName(), req.getTopic());
            Map<?, ?> result = aiProxyService.evaluateWithKnowledge(req);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Knowledge evaluation failed: {}", e.getMessage());
            return ResponseEntity.status(503).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Knowledge Search ──

    @PostMapping("/knowledge/search")
    public ResponseEntity<?> searchKnowledge(
            @RequestBody AiDTOs.KnowledgeSearchRequest req,
            Authentication auth) {
        try {
            Map<?, ?> result = aiProxyService.searchKnowledge(req);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Knowledge search failed: {}", e.getMessage());
            return ResponseEntity.status(503).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Health Check ──

    @GetMapping("/health")
    public ResponseEntity<?> health(Authentication auth) {
        Map<?, ?> healthResult = aiProxyService.checkHealth();
        return ResponseEntity.ok(healthResult);
    }

    // ── DSA Topics ──

    @GetMapping("/dsa-interview/topics")
    public ResponseEntity<?> getDsaTopics(Authentication auth) {
        // Return DSA topics directly without calling AI service
        return ResponseEntity.ok(Map.of(
                "topics", java.util.List.of(
                        Map.of("id", "arrays", "label", "Arrays & Strings", "icon", "🔢"),
                        Map.of("id", "linked_lists", "label", "Linked Lists", "icon", "🔗"),
                        Map.of("id", "trees", "label", "Trees & Heaps", "icon", "🌳"),
                        Map.of("id", "graphs", "label", "Graphs", "icon", "🕸️"),
                        Map.of("id", "dynamic_programming", "label", "Dynamic Programming", "icon", "🧠"),
                        Map.of("id", "greedy", "label", "Greedy", "icon", "💡"),
                        Map.of("id", "backtracking", "label", "Backtracking", "icon", "↩️"),
                        Map.of("id", "binary_search", "label", "Binary Search", "icon", "🔍"),
                        Map.of("id", "sorting", "label", "Sorting", "icon", "📊"),
                        Map.of("id", "hashing", "label", "Hashing", "icon", "#️⃣"),
                        Map.of("id", "stacks_queues", "label", "Stacks & Queues", "icon", "📚"),
                        Map.of("id", "strings", "label", "Strings", "icon", "📝"),
                        Map.of("id", "tries", "label", "Tries", "icon", "🌐"),
                        Map.of("id", "math", "label", "Math & Bit Manipulation", "icon", "∑")
                )
        ));
    }
}
