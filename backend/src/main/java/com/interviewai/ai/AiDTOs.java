package com.interviewai.ai;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

/**
 * DTOs for AI Service communication.
 * Spring Boot → Python FastAPI request/response models.
 */
public class AiDTOs {

    // ── Company Interview ──

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class CompanyInterviewRequest {
        private String company;
        private String role;
        private int count;
        private String difficulty;
        @JsonProperty("question_types")
        @JsonAlias("questionTypes")
        private List<String> questionTypes;
        @JsonProperty("experience_level")
        @JsonAlias("experienceLevel")
        private String experienceLevel;
    }

    // ── DSA Interview ──

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class DsaInterviewRequest {
        private List<String> topics;
        private String difficulty;
        private int count;
        private String company;
        @JsonProperty("experience_level")
        @JsonAlias("experienceLevel")
        private String experienceLevel;
    }

    // ── Knowledge Evaluation ──

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class KnowledgeEvalRequest {
        private String question;
        private String answer;
        private String topic;
        @JsonProperty("question_type")
        @JsonAlias("questionType")
        private String questionType;
    }

    // ── Knowledge Search ──

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class KnowledgeSearchRequest {
        private String query;
        @JsonProperty("topic_filter")
        @JsonAlias("topicFilter")
        private String topicFilter;
    }

    // ── Embedding ──

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class EmbedResumeRequest {
        private Long userId;
        private String resumeText;
        private Long resumeId;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class EmbedJdRequest {
        private Long userId;
        private String jdText;
        private Long jdId;
    }
}
