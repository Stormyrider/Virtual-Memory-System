import java.util.*;
import java.util.regex.*;

/**
 * Tiny zero-dependency JSON parser and serializer.
 * Keeps the Java backend 100% pure JDK (no Maven, Gradle, or external JARs needed).
 */
public class JsonUtil {

    // ---------- JSON REQUEST PARSING ----------

    public static Models.SimRequest parseSimRequest(String json) {
        Models.SimRequest req = new Models.SimRequest();
        req.references = extractIntArray(json, "references");
        req.addressMode = extractBoolean(json, "addressMode", false);
        req.frames = extractInt(json, "frames", 3);
        req.pageSize = extractInt(json, "pageSize", 4096);
        req.tlbCapacity = extractInt(json, "tlbCapacity", 2);
        req.algorithm = extractString(json, "algorithm", "FIFO");
        req.tlbTimeNs = extractDouble(json, "tlbTimeNs", 20.0);
        req.memTimeNs = extractDouble(json, "memTimeNs", 100.0);
        req.faultTimeUs = extractDouble(json, "faultTimeUs", 8000.0);
        return req;
    }

    private static int[] extractIntArray(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\\[([^\\]]*)\\]").matcher(json);
        if (!m.find()) return new int[0];
        String body = m.group(1).trim();
        if (body.isEmpty()) return new int[0];
        String[] parts = body.split(",");
        int[] out = new int[parts.length];
        for (int i = 0; i < parts.length; i++) {
            out[i] = Integer.parseInt(parts[i].trim());
        }
        return out;
    }

    private static int extractInt(String json, String key, int def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(-?\\d+)").matcher(json);
        return m.find() ? Integer.parseInt(m.group(1)) : def;
    }

    private static double extractDouble(String json, String key, double def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)").matcher(json);
        return m.find() ? Double.parseDouble(m.group(1)) : def;
    }

    private static boolean extractBoolean(String json, String key, boolean def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(true|false)").matcher(json);
        return m.find() ? Boolean.parseBoolean(m.group(1)) : def;
    }

    private static String extractString(String json, String key, String def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        return m.find() ? m.group(1) : def;
    }

    // ---------- JSON RESPONSE SERIALIZATION ----------

    public static String errorJson(String message) {
        return "{\"error\":\"" + esc(message) + "\"}";
    }

    public static String toJson(Models.SimResult r) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"algorithm\":\"").append(esc(r.algorithm)).append("\",");
        sb.append("\"frames\":").append(r.frames).append(",");
        sb.append("\"pageSize\":").append(r.pageSize).append(",");
        sb.append("\"tlbCapacity\":").append(r.tlbCapacity).append(",");
        sb.append("\"totalReferences\":").append(r.totalReferences).append(",");
        sb.append("\"uniquePages\":").append(r.uniquePages).append(",");
        sb.append("\"pageHits\":").append(r.pageHits).append(",");
        sb.append("\"pageFaults\":").append(r.pageFaults).append(",");
        sb.append("\"hitRatio\":").append(num(r.hitRatio)).append(",");
        sb.append("\"faultRate\":").append(num(r.faultRate)).append(",");
        sb.append("\"tlbHits\":").append(r.tlbHits).append(",");
        sb.append("\"tlbMisses\":").append(r.tlbMisses).append(",");
        sb.append("\"tlbHitRatio\":").append(num(r.tlbHitRatio)).append(",");
        sb.append("\"eatMemoryNs\":").append(num(r.eatMemoryNs)).append(",");
        sb.append("\"eatTotalUs\":").append(num(r.eatTotalUs)).append(",");
        sb.append("\"thrashingRisk\":").append(r.thrashingRisk).append(",");
        sb.append("\"thrashingMessage\":\"").append(esc(r.thrashingMessage)).append("\",");
        sb.append("\"steps\":[");
        for (int i = 0; i < r.steps.size(); i++) {
            if (i > 0) sb.append(",");
            appendStep(sb, r.steps.get(i));
        }
        sb.append("]}");
        return sb.toString();
    }

    private static void appendStep(StringBuilder sb, Models.StepLog s) {
        sb.append("{");
        sb.append("\"step\":").append(s.step).append(",");
        sb.append("\"rawInput\":").append(s.rawInput).append(",");
        sb.append("\"virtualAddress\":").append(s.virtualAddress).append(",");
        sb.append("\"pageNumber\":").append(s.pageNumber).append(",");
        sb.append("\"offset\":").append(s.offset).append(",");
        sb.append("\"frameNumber\":").append(s.frameNumber).append(",");
        sb.append("\"physicalAddress\":").append(s.physicalAddress).append(",");
        sb.append("\"tlbHit\":").append(s.tlbHit).append(",");
        sb.append("\"pageHit\":").append(s.pageHit).append(",");
        sb.append("\"victimPage\":").append(s.victimPage).append(",");
        sb.append("\"clockHand\":").append(s.clockHand).append(",");
        sb.append("\"action\":\"").append(esc(s.action)).append("\",");
        sb.append("\"frameSnapshot\":").append(intArrayJson(s.frameSnapshot)).append(",");
        sb.append("\"refBitsSnapshot\":").append(intArrayJson(s.refBitsSnapshot)).append(",");
        sb.append("\"tlbSnapshot\":[");
        for (int i = 0; i < s.tlbSnapshot.size(); i++) {
            if (i > 0) sb.append(",");
            Models.TlbEntry t = s.tlbSnapshot.get(i);
            sb.append("{\"page\":").append(t.page).append(",\"frame\":").append(t.frame).append("}");
        }
        sb.append("],\"pageTableSnapshot\":[");
        for (int i = 0; i < s.pageTableSnapshot.size(); i++) {
            if (i > 0) sb.append(",");
            Models.PageTableEntry p = s.pageTableSnapshot.get(i);
            sb.append("{\"page\":").append(p.page)
              .append(",\"frame\":").append(p.frame)
              .append(",\"valid\":").append(p.valid)
              .append(",\"refBit\":").append(p.refBit).append("}");
        }
        sb.append("]}");
    }

    public static String toJson(Models.CompareResult c) {
        StringBuilder sb = new StringBuilder();
        sb.append("{\"summaries\":[");
        for (int i = 0; i < c.summaries.size(); i++) {
            if (i > 0) sb.append(",");
            Models.AlgoSummary s = c.summaries.get(i);
            sb.append("{")
              .append("\"algorithm\":\"").append(esc(s.algorithm)).append("\",")
              .append("\"pageFaults\":").append(s.pageFaults).append(",")
              .append("\"pageHits\":").append(s.pageHits).append(",")
              .append("\"hitRatio\":").append(num(s.hitRatio)).append(",")
              .append("\"faultRate\":").append(num(s.faultRate)).append(",")
              .append("\"tlbHitRatio\":").append(num(s.tlbHitRatio)).append(",")
              .append("\"eatMemoryNs\":").append(num(s.eatMemoryNs)).append(",")
              .append("\"eatTotalUs\":").append(num(s.eatTotalUs)).append(",")
              .append("\"thrashingRisk\":").append(s.thrashingRisk)
              .append("}");
        }
        sb.append("],\"beladyCurve\":[");
        for (int i = 0; i < c.beladyCurve.size(); i++) {
            if (i > 0) sb.append(",");
            Models.BeladyRow r = c.beladyCurve.get(i);
            sb.append("{")
              .append("\"frames\":").append(r.frames).append(",")
              .append("\"FIFO\":").append(r.fifo).append(",")
              .append("\"LRU\":").append(r.lru).append(",")
              .append("\"OPT\":").append(r.opt).append(",")
              .append("\"CLOCK\":").append(r.clock)
              .append("}");
        }
        sb.append("],\"beladyAlerts\":[");
        for (int i = 0; i < c.beladyAlerts.size(); i++) {
            if (i > 0) sb.append(",");
            Models.BeladyAlert a = c.beladyAlerts.get(i);
            sb.append("{")
              .append("\"algorithm\":\"").append(esc(a.algorithm)).append("\",")
              .append("\"fromFrames\":").append(a.fromFrames).append(",")
              .append("\"toFrames\":").append(a.toFrames).append(",")
              .append("\"fromFaults\":").append(a.fromFaults).append(",")
              .append("\"toFaults\":").append(a.toFaults).append(",")
              .append("\"message\":\"").append(esc(a.message)).append("\"")
              .append("}");
        }
        sb.append("]}");
        return sb.toString();
    }

    private static String intArrayJson(int[] arr) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(",");
            sb.append(arr[i]);
        }
        sb.append("]");
        return sb.toString();
    }

    private static String num(double d) {
        return String.format(Locale.US, "%.2f", d);
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ");
    }
}
