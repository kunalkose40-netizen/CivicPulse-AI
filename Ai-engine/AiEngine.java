import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

public class AiEngine {

    public static void main(String[] args) throws IOException {
        int port = 8000;
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/analyze", (HttpExchange exchange) -> {
            // CORS headers
            exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "POST, OPTIONS");
            exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");

            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            InputStream is = exchange.getRequestBody();
            String body = new String(is.readAllBytes(), StandardCharsets.UTF_8).toLowerCase();

            String responseJson = analyzeIssue(body);
            byte[] responseBytes = responseJson.getBytes(StandardCharsets.UTF_8);

            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, responseBytes.length);

            try (OutputStream os = exchange.getResponseBody()) {
                os.write(responseBytes);
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("CivicPulse Java AI Engine running at http://127.0.0.1:" + port + "/analyze");
    }

    private static String analyzeIssue(String text) {
        String category = "General Civic Issue";
        String department = "Municipal Corporation";
        String priority = "Low";
        int score = 35;

        // Category & Department detection
        if (containsAny(text, "pothole", "gadda", "road", "sadak", "bridge", "highway")) {
            category = "Road & Infrastructure";
            department = "PWD (Public Works Dept)";
            score = 65;
        } else if (containsAny(text, "garbage", "kachra", "trash", "waste", "drain", "naali", "sewage", "safai")) {
            category = "Sanitation & Drainage";
            department = "Municipal Corporation";
            score = 60;
        } else if (containsAny(text, "water", "paani", "pipe", "leak", "tap", "supply")) {
            category = "Water Supply";
            department = "PHE / Jal Nigam";
            score = 70;
        } else if (containsAny(text, "light", "bijli", "electric", "pole", "wire", "transformer", "current", "dark")) {
            category = "Streetlight / Electricity";
            department = "MP Electricity Board";
            score = 70;
        }

        // Urgency / Severity boost
        if (containsAny(text, "accident", "danger", "emergency", "fire", "spark", "flood", "hospital", "school", "urgent", "broken", "huge", "bada")) {
            score = Math.min(95, score + 25);
        } else if (containsAny(text, "days", "week", "blocked", "jam", "smell", "dirty", "leaking")) {
            score = Math.min(85, score + 10);
        }

        // Priority level
        if (score >= 75) {
            priority = "High";
        } else if (score >= 50) {
            priority = "Medium";
        } else {
            priority = "Low";
        }

        return String.format(
            "{\"category\":\"%s\",\"department\":\"%s\",\"priority\":\"%s\",\"priorityScore\":%d}",
            category, department, priority, score
        );
    }

    private static boolean containsAny(String text, String... keywords) {
        for (String key : keywords) {
            if (text.contains(key)) return true;
        }
        return false;
    }
}