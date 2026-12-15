import java.util.List;

/**
 * Clean, lightweight data models for the VM-Sim Virtual Memory Simulator.
 * Every class maps directly to core Operating Systems concepts:
 * Page Table Entries, TLB Cache Entries, Step Logs, and Benchmark Results.
 */
public class Models {

    public static class SimRequest {
        public int[] references;
        public boolean addressMode = false; // false = page numbers, true = virtual addresses
        public int frames = 3;
        public int pageSize = 4096;
        public int tlbCapacity = 2;
        public String algorithm = "FIFO";   // FIFO, LRU, OPT, CLOCK
        public double tlbTimeNs = 20.0;     // TLB lookup time (ns)
        public double memTimeNs = 100.0;    // Main RAM access time (ns)
        public double faultTimeUs = 8000.0; // Disk page-fault service time (us)
    }

    public static class TlbEntry {
        public int page;
        public int frame;

        public TlbEntry(int page, int frame) {
            this.page = page;
            this.frame = frame;
        }
    }

    public static class PageTableEntry {
        public int page;
        public int frame;     // -1 when invalid (not in RAM)
        public boolean valid; // Valid/Invalid bit
        public int refBit;    // Reference bit (used by Clock / Second-Chance)

        public PageTableEntry(int page, int frame, boolean valid, int refBit) {
            this.page = page;
            this.frame = frame;
            this.valid = valid;
            this.refBit = refBit;
        }

        public PageTableEntry copy() {
            return new PageTableEntry(page, frame, valid, refBit);
        }
    }

    public static class StepLog {
        public int step;
        public int rawInput;
        public int virtualAddress;
        public int pageNumber;
        public int offset;
        public int frameNumber;
        public int physicalAddress;
        public boolean tlbHit;
        public boolean pageHit;
        public int victimPage; // -1 if no eviction occurred
        public int clockHand;  // Current Clock pointer index
        public String action;
        public int[] frameSnapshot;
        public int[] refBitsSnapshot;
        public List<TlbEntry> tlbSnapshot;
        public List<PageTableEntry> pageTableSnapshot;
    }

    public static class SimResult {
        public String algorithm;
        public int frames;
        public int pageSize;
        public int tlbCapacity;
        public int totalReferences;
        public int uniquePages;
        public int pageHits;
        public int pageFaults;
        public double hitRatio;
        public double faultRate;
        public int tlbHits;
        public int tlbMisses;
        public double tlbHitRatio;
        public double eatMemoryNs;  // TLB + RAM Effective Access Time (ns)
        public double eatTotalUs;   // Demand Paging EAT including disk faults (us)
        public boolean thrashingRisk;
        public String thrashingMessage;
        public List<StepLog> steps;
    }

    public static class AlgoSummary {
        public String algorithm;
        public int pageFaults;
        public int pageHits;
        public double hitRatio;
        public double faultRate;
        public double tlbHitRatio;
        public double eatMemoryNs;
        public double eatTotalUs;
        public boolean thrashingRisk;
    }

    public static class BeladyRow {
        public int frames;
        public int fifo;
        public int lru;
        public int opt;
        public int clock;
    }

    public static class BeladyAlert {
        public String algorithm;
        public int fromFrames;
        public int toFrames;
        public int fromFaults;
        public int toFaults;
        public String message;
    }

    public static class CompareResult {
        public List<AlgoSummary> summaries;
        public List<BeladyRow> beladyCurve;
        public List<BeladyAlert> beladyAlerts;
    }
}
