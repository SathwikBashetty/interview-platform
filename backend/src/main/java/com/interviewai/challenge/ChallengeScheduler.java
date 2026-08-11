package com.interviewai.challenge;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.*;

@Component
@RequiredArgsConstructor
public class ChallengeScheduler {

    private final ChallengeRepository challengeRepo;

    @Value("${google.gemini.key}")
    private String apiKey;

    private static final String GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    @Scheduled(cron = "0 0 0 * * *")
    public void generateDailyChallenge() {
        generateAndSave(LocalDate.now());
    }

    public DailyChallenge generateAndSave(LocalDate date) {
        try {
            String prompt = "You are a technical interview coach. Generate exactly ONE daily interview challenge for today: " + date + ".\n" +
                    "Randomly pick ONE type — either a coding problem OR a behavioral question.\n" +
                    "Respond ONLY in this exact JSON format (no markdown, no extra text):\n" +
                    "{\n" +
                    "  \"title\": \"<short title>\",\n" +
                    "  \"type\": \"<coding or behavioral>\",\n" +
                    "  \"difficulty\": \"<Easy or Medium or Hard>\",\n" +
                    "  \"topic\": \"<topic category>\",\n" +
                    "  \"description\": \"<2-3 sentence description>\",\n" +
                    "  \"hint\": \"<one helpful hint without giving away the answer>\"\n" +
                    "}";

            RestTemplate rest = new RestTemplate();
            Map<String, Object> part = new HashMap<>();
            part.put("text", prompt);
            Map<String, Object> content = new HashMap<>();
            content.put("parts", List.of(part));
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", List.of(content));

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("x-goog-api-key", apiKey);
            headers.set("Content-Type", "application/json");

            org.springframework.http.HttpEntity<Map<String, Object>> entity = new org.springframework.http.HttpEntity<>(
                    requestBody, headers);

            Map<?, ?> response = rest.postForObject(GEMINI_URL + "?key=" + apiKey, entity, Map.class);

            List<?> candidates = (List<?>) response.get("candidates");
            Map<?, ?> firstCandidate = (Map<?, ?>) candidates.get(0);
            Map<?, ?> contentMap = (Map<?, ?>) firstCandidate.get("content");
            List<?> parts = (List<?>) contentMap.get("parts");
            Map<?, ?> firstPart = (Map<?, ?>) parts.get(0);
            String text = (String) firstPart.get("text");
            
            String clean = text.replaceAll("```json|```", "").trim();
            ObjectMapper mapper = new ObjectMapper();
            Map<?, ?> parsed = mapper.readValue(clean, Map.class);

            DailyChallenge challenge = DailyChallenge.builder()
                    .date(date)
                    .title((String) parsed.get("title"))
                    .type((String) parsed.get("type"))
                    .difficulty((String) parsed.get("difficulty"))
                    .topic((String) parsed.get("topic"))
                    .description((String) parsed.get("description"))
                    .hint((String) parsed.get("hint"))
                    .build();

            return challengeRepo.save(challenge);
        } catch (Exception e) {
            return null;
        }
    }
}