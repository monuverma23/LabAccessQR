import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

public class SimpleWebServer {
    private static final int PORT = 8000;
    private static final Path SITE_ROOT = Paths.get(".");

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/", new StaticFileHandler());
        server.createContext("/submit", new SubmitHandler());
        server.setExecutor(null);

        System.out.println("Server started at http://localhost:" + PORT);
        server.start();
    }

    static class StaticFileHandler implements HttpHandler {
        private static final Map<String, String> MIME_TYPES = createMimeTypes();

        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/")) {
                path = "/index.html";
            }

            Path file = SITE_ROOT.resolve(path.substring(1)).normalize();
            if (!file.startsWith(SITE_ROOT) || !Files.exists(file) || Files.isDirectory(file)) {
                send404(exchange);
                return;
            }

            String contentType = MIME_TYPES.getOrDefault(getFileExtension(file), "application/octet-stream");
            byte[] bytes = Files.readAllBytes(file);
            exchange.getResponseHeaders().set("Content-Type", contentType + "; charset=utf-8");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        }

        private static void send404(HttpExchange exchange) throws IOException {
            String message = "404 Not Found";
            exchange.sendResponseHeaders(404, message.length());
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(message.getBytes(StandardCharsets.UTF_8));
            }
        }

        private static String getFileExtension(Path file) {
            String name = file.getFileName().toString();
            int idx = name.lastIndexOf('.');
            return idx >= 0 ? name.substring(idx + 1) : "";
        }

        private static Map<String, String> createMimeTypes() {
            Map<String, String> map = new HashMap<>();
            map.put("html", "text/html");
            map.put("css", "text/css");
            map.put("js", "application/javascript");
            map.put("png", "image/png");
            map.put("jpg", "image/jpeg");
            map.put("jpeg", "image/jpeg");
            map.put("svg", "image/svg+xml");
            map.put("json", "application/json");
            return map;
        }
    }

    static class SubmitHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            String requestBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            Map<String, String> formData = parseJson(requestBody);

            String name = formData.getOrDefault("name", "Guest");
            String email = formData.getOrDefault("email", "");
            String message = formData.getOrDefault("message", "");

            System.out.println("Registration received:");
            System.out.println("- Name: " + name);
            System.out.println("- Email: " + email);
            System.out.println("- Message: " + message);

            String responseJson = "{\"message\": \"Thanks for registering, " + escapeJson(name) + "!\"}";
            byte[] bytes = responseJson.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        }

        private static Map<String, String> parseJson(String json) {
            return Arrays.stream(json.replaceAll("[{}]\s*", "").split(","))
                    .map(String::trim)
                    .filter(entry -> entry.contains(":"))
                    .map(entry -> entry.split(":", 2))
                    .collect(Collectors.toMap(
                            pair -> unquote(pair[0].trim()),
                            pair -> unquote(pair[1].trim())
                    ));
        }

        private static String unquote(String value) {
            if (value.startsWith("\"") && value.endsWith("\"")) {
                return value.substring(1, value.length() - 1).replace("\\\"", "\"");
            }
            return value;
        }

        private static String escapeJson(String text) {
            return text.replace("\\", "\\\\").replace("\"", "\\\"");
        }
    }
}
