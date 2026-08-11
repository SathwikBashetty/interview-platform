package com.interviewai.interview;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/interview")
@RequiredArgsConstructor
public class InterviewController {

    private static final Logger log = LoggerFactory.getLogger(InterviewController.class);

    @Value("${google.gemini.key}")
    private String apiKey;

    private static final String GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    private ObjectMapper mapper = new ObjectMapper();

    // ── Generate questions via Claude ──
    @PostMapping("/generate")
    public ResponseEntity<?> generateQuestions(@RequestBody Map<String, Object> body) {
        try {
            List<?> filters = (List<?>) body.get("filters");
            int count = body.get("count") != null ? (int) body.get("count") : 10;
            String difficulty = (String) body.getOrDefault("difficulty", "mixed");
            String projectPrompt = (String) body.getOrDefault("projectPrompt", "");

            String filterLabels = String.join(", ", filters.stream()
                    .map(Object::toString).toList());

            String projectContext = !projectPrompt.isEmpty()
                    ? "\nProject context from the candidate: \"" + projectPrompt + "\""
                    : "";

            String prompt = "You are a senior technical interviewer. Generate exactly " + count +
                    " unique interview questions for a candidate.\n\n" +
                    "Topics to cover: " + filterLabels + "\n" +
                    "Difficulty: " + difficulty + projectContext + "\n\n" +
                    "Rules:\n" +
                    "- Every question must be completely unique and different — no repeating patterns\n" +
                    "- Mix question types: conceptual, problem-solving, scenario-based, deep-dive\n" +
                    "- If DSA is selected, include algorithmic thinking questions\n" +
                    "- - Keep all questions at fresher level, focusing on entry-level interview expectations\n" +
                    "- If project-based, ask about architecture decisions, trade-offs, and challenges\n" +
                    "- Questions should feel like a real senior engineer is asking freshers\n" +
                    "- Vary the difficulty within the selected level\n\n" +
                    "Respond ONLY in this exact JSON format (no markdown, no extra text):\n" +
                    "{\n" +
                    "  \"questions\": [\n" +
                    "    { \"id\": 1, \"topic\": \"<Topic>\", \"question\": \"<The Question>\", \"hint\": \"<Brief Hint>\", \"type\": \"<coding or behavioral>\" }\n"
                    +
                    "  ]\n" +
                    "}";

            Map<?, ?> response = callGemini(prompt);
            String text = extractText(response);
            String clean = text.replaceAll("```json|```", "").trim();
            Map<?, ?> parsed = mapper.readValue(clean, Map.class);

            return ResponseEntity.ok(parsed);
        } catch (Exception e) {
            log.error("Failed to generate questions", e);
            return ResponseEntity.status(500).body(Map.of("error", "Failed to generate questions: " + e.getMessage()));
        }
    }

    // ── Review all answers via Gemini ──
    @PostMapping("/review")
    public ResponseEntity<?> reviewAnswers(@RequestBody Map<String, Object> body) {
        try {
            List<Map<String, Object>> questions = (List<Map<String, Object>>) body.get("questions");
            List<String> answers = (List<String>) body.get("answers");
            log.info("Reviewing {} answers", questions.size());

            StringBuilder qaPairs = new StringBuilder();
            for (int i = 0; i < questions.size(); i++) {
                Map<String, Object> q = questions.get(i);
                String ans = answers.size() > i ? answers.get(i) : "[No answer]";
                qaPairs.append("Q").append(i + 1)
                        .append(" [").append(q.get("topic")).append("]: ")
                        .append(q.get("question")).append("\n")
                        .append("Answer: ").append(ans).append("\n\n");
            }

            String prompt = "You are an expert technical interviewer. Evaluate the following interview session.\n\n" +
                    "Q&A pairs:\n" + qaPairs +
                    "Evaluate each answer and provide an overall assessment.\n\n" +
                    "Respond ONLY in this exact JSON format (no markdown):\n" +
                    "{\n" +
                    "  \"overall_score\": <number 1-10>,\n" +
                    "  \"overall_summary\": \"<2-3 sentence overall assessment>\",\n" +
                    "  \"hire_recommendation\": \"<Strong Yes | Yes | Maybe | No>\",\n" +
                    "  \"evaluations\": [\n" +
                    "    {\n" +
                    "      \"id\": 1,\n" +
                    "      \"score\": <1-10>,\n" +
                    "      \"verdict\": \"<Good | Partial | Poor | Skipped>\",\n" +
                    "      \"feedback\": \"<1-2 sentence specific feedback>\",\n" +
                    "      \"ideal_answer_hint\": \"<brief hint at what ideal answer covers>\"\n" +
                    "    }\n" +
                    "  ]\n" +
                    "}";

            Map<?, ?> response = callGemini(prompt);
            String text = extractText(response);
            String clean = text.replaceAll("```json|```", "").trim();
            Map<?, ?> parsed = mapper.readValue(clean, Map.class);

            return ResponseEntity.ok(parsed);
        } catch (Exception e) {
            log.error("Failed to review answers", e);
            return ResponseEntity.status(500).body(Map.of("error", "Failed to review answers: " + e.getMessage()));
        }
    }

    @PostMapping("/review-behavioral")
    public ResponseEntity<?> reviewBehavioral(@RequestBody Map<String, Object> body) {
        try {
            String question = (String) body.get("question");
            String category = (String) body.get("category");
            String answer = (String) body.get("answer");
            log.info("Reviewing behavioral answer for: {}", question);

            String prompt = "You are an expert behavioral interview coach. Evaluate the following answer.\n" +
                    "Question: \"" + question + "\"\n" +
                    "Category: " + category + "\n" +
                    "Candidate's Answer: \"" + answer + "\"\n" +
                    "Respond in this EXACT JSON format (no markdown):\n" +
                    "{\n" +
                    "  \"score\": <1-10>,\n" +
                    "  \"overall\": \"<2 sentence assessment>\",\n" +
                    "  \"star_analysis\": {\n" +
                    "    \"situation\": \"<note>\",\n" +
                    "    \"task\": \"<note>\",\n" +
                    "    \"action\": \"<note>\",\n" +
                    "    \"result\": \"<note>\"\n" +
                    "  },\n" +
                    "  \"strengths\": [\"<s1>\", \"<s2>\"],\n" +
                    "  \"improvements\": [\"<i1>\", \"<i2>\", \"<i3>\"],\n" +
                    "  \"critical_points\": [\"<c1>\", \"<c2>\"],\n" +
                    "  \"sample_opener\": \"<strong opener>\"\n" +
                    "}";

            Map<?, ?> response = callGemini(prompt);
            String text = extractText(response);
            String clean = text.replaceAll("```json|```", "").trim();
            return ResponseEntity.ok(mapper.readValue(clean, Map.class));
        } catch (Exception e) {
            log.error("Behavioral review failed", e);
            return ResponseEntity.status(500).body(Map.of("error", "Behavioral review failed: " + e.getMessage()));
        }
    }

    @PostMapping("/review-coding")
    public ResponseEntity<?> reviewCoding(@RequestBody Map<String, Object> body) {
        try {
            String title = (String) body.get("title");
            String difficulty = (String) body.get("difficulty");
            String description = (String) body.get("description");
            String code = (String) body.get("code");
            String language = (String) body.get("language");
            log.info("Reviewing coding solution for: {}", title);

            String prompt = "You are an expert coding interviewer reviewing a solution to a LeetCode-style problem.\n" +
                    "Problem: \"" + title + "\"\n" +
                    "Difficulty: " + difficulty + "\n" +
                    "Description: " + description + "\n" +
                    "Candidate's " + language + " solution:\n" +
                    "```" + language + "\n" + code + "\n```\n" +
                    "Provide a structured review in this EXACT JSON format (no markdown, no extra text):\n" +
                    "{\n" +
                    "  \"overall\": \"Brief 1-2 sentence overall assessment\",\n" +
                    "  \"score\": <number 1-10>,\n" +
                    "  \"time_complexity\": \"<e.g. O(n)>\",\n" +
                    "  \"space_complexity\": \"<e.g. O(n)>\",\n" +
                    "  \"is_correct\": <true or false>,\n" +
                    "  \"review\": \"<2-3 sentence detailed review>\",\n" +
                    "  \"critical_points\": [\"<point 1>\", \"<point 2>\", \"<point 3>\"],\n" +
                    "  \"improvements\": [\"<suggestion 1>\", \"<suggestion 2>\"],\n" +
                    "  \"optimal_approach\": \"<Brief description of optimal approach>\"\n" +
                    "}";

            Map<?, ?> response = callGemini(prompt);
            String text = extractText(response);
            String clean = text.replaceAll("```json|```", "").trim();
            return ResponseEntity.ok(mapper.readValue(clean, Map.class));
        } catch (Exception e) {
            log.error("Coding review failed", e);
            return ResponseEntity.status(500).body(Map.of("error", "Coding review failed: " + e.getMessage()));
        }
    }

    // ── Gemini API helper ──
    private Map<?, ?> callGemini(String prompt) {
        RestTemplate rest = new RestTemplate();

        Map<String, Object> part = new HashMap<>();
        part.put("text", prompt);
        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(content));

        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.set("Content-Type", "application/json");

        org.springframework.http.HttpEntity<Map<String, Object>> entity = new org.springframework.http.HttpEntity<>(
                requestBody, headers);

        return rest.postForObject(GEMINI_URL + "?key=" + apiKey, entity, Map.class);
    }

    private String extractText(Map<?, ?> response) {
        try {
            List<?> candidates = (List<?>) response.get("candidates");
            Map<?, ?> firstCandidate = (Map<?, ?>) candidates.get(0);
            Map<?, ?> content = (Map<?, ?>) firstCandidate.get("content");
            List<?> parts = (List<?>) content.get("parts");
            Map<?, ?> firstPart = (Map<?, ?>) parts.get(0);
            return (String) firstPart.get("text");
        } catch (Exception e) {
            throw new RuntimeException("Unexpected Gemini response format: " + e.getMessage());
        }
    }
}