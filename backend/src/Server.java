import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

/**
 * Lightweight Java REST API Server for VM-Sim (Port 8080).
 * Uses Java's built-in HttpServer (JDK 17+) with zero external dependencies.
 *
 * Endpoints:
 *   GET  /api/health   -> Server health check
 *   POST /api/simulate -> Run single-algorithm virtual memory simulation
 *   POST /api/compare  -> Benchmark FIFO, LRU, OPT, CLOCK + Belady's Anomaly curve
 */
public class Server {

    private static final int PORT = 8080;

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

        server.createContext("/api/health", exchange -> {
            if (handleCors(exchange)) return;
            sendJson(exchange, 200, "{\"status\":\"ok\",\"service\":\"VM-Sim Java Engine\"}");
        });

        server.createContext("/api/simulate", exchange -> {
            if (handleCors(exchange)) return;
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJson(exchange, 405, JsonUtil.errorJson("Use POST for /api/simulate"));
                return;
            }
            try {
                String body = readBody(exchange);
                Models.SimRequest req = JsonUtil.parseSimRequest(body);
                Models.SimResult result = VirtualMemoryEngine.simulate(req);
                sendJson(exchange, 200, JsonUtil.toJson(result));
            } catch (IllegalArgumentException e) {
                sendJson(exchange, 400, JsonUtil.errorJson(e.getMessage()));
            } catch (Exception e) {
                sendJson(exchange, 500, JsonUtil.errorJson("Simulation error: " + e.getMessage()));
            }
        });

        server.createContext("/api/compare", exchange -> {
            if (handleCors(exchange)) return;
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJson(exchange, 405, JsonUtil.errorJson("Use POST for /api/compare"));
                return;
            }
            try {
                String body = readBody(exchange);
                Models.SimRequest req = JsonUtil.parseSimRequest(body);
                Models.CompareResult result = VirtualMemoryEngine.compareAll(req);
                sendJson(exchange, 200, JsonUtil.toJson(result));
            } catch (IllegalArgumentException e) {
                sendJson(exchange, 400, JsonUtil.errorJson(e.getMessage()));
            } catch (Exception e) {
                sendJson(exchange, 500, JsonUtil.errorJson("Comparison error: " + e.getMessage()));
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("====================================================");
        System.out.println("  VM-Sim Java Backend running on http://localhost:" + PORT);
        System.out.println("  Endpoints: /api/health, /api/simulate, /api/compare");
        System.out.println("====================================================");
    }

    private static boolean handleCors(HttpExchange exchange) throws IOException {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return true;
        }
        return false;
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        byte[] bytes = exchange.getRequestBody().readAllBytes();
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
