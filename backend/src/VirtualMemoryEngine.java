import java.util.*;

/**
 * Core Virtual Memory Management Simulation Engine.
 * Implements:
 *  1. Address Translation (Virtual Address -> Page # + Offset -> Physical Address)
 *  2. Translation Lookaside Buffer (TLB) with LRU caching & eviction invalidation
 *  3. Page Table with Valid/Invalid & Reference bits
 *  4. Demand Paging with FIFO, LRU, Optimal (OPT), and Clock (Second-Chance)
 *  5. Effective Access Time (EAT), Belady's Anomaly detection, and Thrashing alerts
 */
public class VirtualMemoryEngine {

    private static final List<String> ALGORITHMS = Arrays.asList("FIFO", "LRU", "OPT", "CLOCK");

    public static void validate(Models.SimRequest req) {
        if (req.references == null || req.references.length == 0) {
            throw new IllegalArgumentException("Please enter at least one page number or virtual address.");
        }
        if (req.references.length > 100) {
            throw new IllegalArgumentException("Maximum 100 references allowed per simulation.");
        }
        for (int v : req.references) {
            if (v < 0) {
                throw new IllegalArgumentException("References must be non-negative integers.");
            }
        }
        if (req.frames < 1 || req.frames > 16) {
            throw new IllegalArgumentException("Frame count must be between 1 and 16.");
        }
        if (req.pageSize < 64 || req.pageSize > 65536) {
            throw new IllegalArgumentException("Page size must be between 64 and 65536 bytes.");
        }
        if (req.tlbCapacity < 0 || req.tlbCapacity > 16) {
            throw new IllegalArgumentException("TLB capacity must be between 0 and 16.");
        }
        String algo = req.algorithm == null ? "" : req.algorithm.toUpperCase(Locale.US);
        if (!ALGORITHMS.contains(algo)) {
            throw new IllegalArgumentException("Unsupported algorithm. Choose FIFO, LRU, OPT, or CLOCK.");
        }
        req.algorithm = algo;
    }

    public static Models.SimResult simulate(Models.SimRequest req) {
        validate(req);

        int n = req.references.length;
        int[] pages = new int[n];
        int[] offsets = new int[n];
        int[] vAddrs = new int[n];

        // Step 1: Decode Virtual Addresses or Direct Page Numbers
        for (int i = 0; i < n; i++) {
            int raw = req.references[i];
            if (req.addressMode) {
                vAddrs[i] = raw;
                pages[i] = raw / req.pageSize;
                offsets[i] = raw % req.pageSize;
            } else {
                pages[i] = raw;
                offsets[i] = 0;
                vAddrs[i] = raw * req.pageSize;
            }
        }

        // Physical RAM state
        int[] ram = new int[req.frames];
        Arrays.fill(ram, -1); // -1 means empty frame
        int[] refBits = new int[req.frames];
        int[] lastUsed = new int[req.frames];
        Arrays.fill(lastUsed, -1);

        Queue<Integer> fifoQueue = new LinkedList<>();
        int clockHand = 0;

        // OS Memory Structures: Page Table (sorted by page #) & TLB Cache (LRU order)
        TreeMap<Integer, Models.PageTableEntry> pageTable = new TreeMap<>();
        LinkedHashMap<Integer, Integer> tlb = new LinkedHashMap<>();

        int pageHits = 0, pageFaults = 0;
        int tlbHits = 0, tlbMisses = 0;
        List<Models.StepLog> steps = new ArrayList<>();

        // Step 2: Execute Demand Paging Simulation Step-by-Step
        for (int i = 0; i < n; i++) {
            int page = pages[i];
            int offset = offsets[i];

            pageTable.putIfAbsent(page, new Models.PageTableEntry(page, -1, false, 0));
            Models.PageTableEntry pte = pageTable.get(page);

            // 2a. Check TLB first (if enabled)
            boolean tlbHit = false;
            if (req.tlbCapacity > 0) {
                if (tlb.containsKey(page)) {
                    tlbHit = true;
                    tlbHits++;
                    int cachedFrame = tlb.remove(page);
                    tlb.put(page, cachedFrame); // Refresh LRU position in TLB
                } else {
                    tlbMisses++;
                }
            }

            boolean pageHit;
            int frame;
            int victimPage = -1;
            String action;

            // 2b. Check Page Table Valid/Invalid Bit
            if (pte.valid) {
                // PAGE HIT
                pageHit = true;
                pageHits++;
                frame = pte.frame;
                lastUsed[frame] = i;
                refBits[frame] = 1;
                action = tlbHit
                    ? "TLB Hit -> Direct translation to Frame " + frame
                    : (req.tlbCapacity > 0
                        ? "TLB Miss, Page Table Hit -> Frame " + frame + " cached in TLB"
                        : "Page Table Hit -> Mapped to Frame " + frame);
            } else {
                // PAGE FAULT (Demand Paging)
                pageHit = false;
                pageFaults++;

                int freeFrame = findFreeFrame(ram);
                if (freeFrame != -1) {
                    // Empty physical frame available
                    frame = freeFrame;
                    ram[frame] = page;
                    refBits[frame] = 1;
                    lastUsed[frame] = i;
                    fifoQueue.add(frame);
                    if (req.algorithm.equals("CLOCK")) {
                        clockHand = (frame + 1) % req.frames;
                    }
                    action = "Page Fault -> Loaded Page " + page + " into free Frame " + frame;
                } else {
                    // Physical RAM is full -> Select victim frame using chosen policy
                    int victimFrame;
                    switch (req.algorithm) {
                        case "FIFO":
                            victimFrame = fifoQueue.poll();
                            fifoQueue.add(victimFrame);
                            break;
                        case "LRU":
                            victimFrame = findLruFrame(lastUsed);
                            break;
                        case "OPT":
                            victimFrame = findOptimalFrame(ram, pages, i);
                            break;
                        case "CLOCK":
                            while (refBits[clockHand] == 1) {
                                refBits[clockHand] = 0; // Give second chance!
                                clockHand = (clockHand + 1) % req.frames;
                            }
                            victimFrame = clockHand;
                            clockHand = (clockHand + 1) % req.frames;
                            break;
                        default:
                            victimFrame = 0;
                    }

                    // Evict victim: invalidate in BOTH Page Table and TLB
                    victimPage = ram[victimFrame];
                    Models.PageTableEntry victimPte = pageTable.get(victimPage);
                    if (victimPte != null) {
                        victimPte.valid = false;
                        victimPte.frame = -1;
                        victimPte.refBit = 0;
                    }
                    tlb.remove(victimPage);

                    // Load new page into victim frame
                    frame = victimFrame;
                    ram[frame] = page;
                    refBits[frame] = 1;
                    lastUsed[frame] = i;
                    action = "Page Fault (" + req.algorithm + ") -> Evicted Page "
                        + victimPage + " from Frame " + frame + "; Loaded Page " + page;
                }

                // Mark new page Valid in Page Table
                pte.valid = true;
                pte.frame = frame;
                pte.refBit = 1;
            }

            // Keep Page Table reference bits synced with RAM (important after Clock sweeps)
            for (int f = 0; f < req.frames; f++) {
                if (ram[f] != -1) {
                    pageTable.get(ram[f]).refBit = refBits[f];
                }
            }

            // 2c. Update TLB on TLB Miss
            if (req.tlbCapacity > 0 && !tlbHit) {
                if (tlb.size() >= req.tlbCapacity) {
                    Integer oldestPage = tlb.keySet().iterator().next();
                    tlb.remove(oldestPage);
                }
                tlb.put(page, frame);
            }

            // 2d. Save Step Snapshot for UI Visualization
            Models.StepLog log = new Models.StepLog();
            log.step = i + 1;
            log.rawInput = req.references[i];
            log.virtualAddress = vAddrs[i];
            log.pageNumber = page;
            log.offset = offset;
            log.frameNumber = frame;
            log.physicalAddress = frame * req.pageSize + offset;
            log.tlbHit = tlbHit;
            log.pageHit = pageHit;
            log.victimPage = victimPage;
            log.clockHand = clockHand;
            log.action = action;
            log.frameSnapshot = Arrays.copyOf(ram, ram.length);
            log.refBitsSnapshot = Arrays.copyOf(refBits, refBits.length);

            log.tlbSnapshot = new ArrayList<>();
            for (Map.Entry<Integer, Integer> e : tlb.entrySet()) {
                log.tlbSnapshot.add(new Models.TlbEntry(e.getKey(), e.getValue()));
            }

            log.pageTableSnapshot = new ArrayList<>();
            for (Models.PageTableEntry entry : pageTable.values()) {
                log.pageTableSnapshot.add(entry.copy());
            }
            steps.add(log);
        }

        // Step 3: Compute Summary Metrics & Effective Access Time (EAT)
        Models.SimResult res = new Models.SimResult();
        res.algorithm = req.algorithm;
        res.frames = req.frames;
        res.pageSize = req.pageSize;
        res.tlbCapacity = req.tlbCapacity;
        res.totalReferences = n;
        res.uniquePages = pageTable.size();
        res.pageHits = pageHits;
        res.pageFaults = pageFaults;
        res.hitRatio = round2((pageHits * 100.0) / n);
        res.faultRate = round2((pageFaults * 100.0) / n);
        res.tlbHits = tlbHits;
        res.tlbMisses = tlbMisses;
        res.tlbHitRatio = req.tlbCapacity > 0 ? round2((tlbHits * 100.0) / n) : 0.0;

        // Memory EAT (TLB + RAM in nanoseconds)
        double h = req.tlbCapacity > 0 ? (double) tlbHits / n : 0.0;
        double eatMem = req.tlbCapacity > 0
            ? h * (req.tlbTimeNs + req.memTimeNs) + (1.0 - h) * (req.tlbTimeNs + 2.0 * req.memTimeNs)
            : 2.0 * req.memTimeNs;
        res.eatMemoryNs = round2(eatMem);

        // Total Demand Paging EAT (including disk page-fault penalty in microseconds)
        double p = (double) pageFaults / n;
        res.eatTotalUs = round2((1.0 - p) * (eatMem / 1000.0) + p * req.faultTimeUs);

        // Step 4: Thrashing Risk Detection
        boolean highFaults = res.faultRate >= 65.0 || (res.faultRate >= 55.0 && req.frames < res.uniquePages);
        res.thrashingRisk = highFaults;
        if (highFaults) {
            res.thrashingMessage = String.format(Locale.US,
                "Thrashing Risk Detected: %.1f%% page fault rate (%d frames allocated for %d unique pages). Increase physical frames to stabilize performance.",
                res.faultRate, req.frames, res.uniquePages);
        } else {
            res.thrashingMessage = "Memory behavior is stable — frame allocation is sufficient for this working set.";
        }

        res.steps = steps;
        return res;
    }

    /**
     * Benchmarks all 4 algorithms side-by-side and sweeps frame counts
     * from 1..maxFrames to visualize & automatically detect Belady's Anomaly.
     */
    public static Models.CompareResult compareAll(Models.SimRequest baseReq) {
        validate(baseReq);

        Models.CompareResult compare = new Models.CompareResult();
        compare.summaries = new ArrayList<>();
        compare.beladyCurve = new ArrayList<>();
        compare.beladyAlerts = new ArrayList<>();

        // 1. Run all 4 algorithms on the configured frame count
        for (String algo : ALGORITHMS) {
            Models.SimRequest copy = copyReq(baseReq, algo, baseReq.frames);
            Models.SimResult r = simulate(copy);

            Models.AlgoSummary s = new Models.AlgoSummary();
            s.algorithm = algo;
            s.pageFaults = r.pageFaults;
            s.pageHits = r.pageHits;
            s.hitRatio = r.hitRatio;
            s.faultRate = r.faultRate;
            s.tlbHitRatio = r.tlbHitRatio;
            s.eatMemoryNs = r.eatMemoryNs;
            s.eatTotalUs = r.eatTotalUs;
            s.thrashingRisk = r.thrashingRisk;
            compare.summaries.add(s);
        }

        // 2. Sweep frames from 1..maxFrames to plot Belady's Anomaly curve
        int maxFrames = Math.min(10, Math.max(7, baseReq.frames + 2));
        Map<String, Integer> prevFaults = new HashMap<>();

        for (int f = 1; f <= maxFrames; f++) {
            Models.BeladyRow row = new Models.BeladyRow();
            row.frames = f;

            for (String algo : ALGORITHMS) {
                int faults = simulate(copyReq(baseReq, algo, f)).pageFaults;
                switch (algo) {
                    case "FIFO":  row.fifo = faults;  break;
                    case "LRU":   row.lru = faults;   break;
                    case "OPT":   row.opt = faults;   break;
                    case "CLOCK": row.clock = faults; break;
                }

                // Detect Belady's Anomaly: more frames caused MORE page faults!
                if (prevFaults.containsKey(algo) && faults > prevFaults.get(algo)) {
                    Models.BeladyAlert alert = new Models.BeladyAlert();
                    alert.algorithm = algo;
                    alert.fromFrames = f - 1;
                    alert.toFrames = f;
                    alert.fromFaults = prevFaults.get(algo);
                    alert.toFaults = faults;
                    alert.message = String.format(Locale.US,
                        "Belady's Anomaly in %s: Increasing frames from %d to %d increased page faults from %d to %d!",
                        algo, f - 1, f, prevFaults.get(algo), faults);
                    compare.beladyAlerts.add(alert);
                }
                prevFaults.put(algo, faults);
            }
            compare.beladyCurve.add(row);
        }

        return compare;
    }

    // --- Helper Methods (short & clear for Viva explanation) ---

    private static int findFreeFrame(int[] ram) {
        for (int f = 0; f < ram.length; f++) {
            if (ram[f] == -1) return f;
        }
        return -1;
    }

    private static int findLruFrame(int[] lastUsed) {
        int victim = 0;
        for (int f = 1; f < lastUsed.length; f++) {
            if (lastUsed[f] < lastUsed[victim]) {
                victim = f;
            }
        }
        return victim;
    }

    private static int findOptimalFrame(int[] ram, int[] pages, int currentIndex) {
        int victim = 0;
        int farthestNextUse = -1;
        for (int f = 0; f < ram.length; f++) {
            int nextUse = Integer.MAX_VALUE;
            for (int k = currentIndex + 1; k < pages.length; k++) {
                if (pages[k] == ram[f]) {
                    nextUse = k;
                    break;
                }
            }
            if (nextUse == Integer.MAX_VALUE) {
                return f; // Never used again -> ideal victim immediately
            }
            if (nextUse > farthestNextUse) {
                farthestNextUse = nextUse;
                victim = f;
            }
        }
        return victim;
    }

    private static Models.SimRequest copyReq(Models.SimRequest src, String algo, int frames) {
        Models.SimRequest c = new Models.SimRequest();
        c.references = src.references;
        c.addressMode = src.addressMode;
        c.frames = frames;
        c.pageSize = src.pageSize;
        c.tlbCapacity = src.tlbCapacity;
        c.algorithm = algo;
        c.tlbTimeNs = src.tlbTimeNs;
        c.memTimeNs = src.memTimeNs;
        c.faultTimeUs = src.faultTimeUs;
        return c;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
