# VM-Sim — Interactive Virtual Memory Management Simulator

**Course:** CSC203 Operating Systems (Fall 2026) — UIT University  
**Team:** Ahmed Ghazali (24FA-045-SE), Ahmed Hassan, Abdul Ahad (24FA-001-SE), Daniyal Ali  
**Architecture:** Pure Java (JDK 17+) REST Backend + React (Vite) Interactive Dashboard

---

## 1. Prerequisites
- **Java JDK 17+** (`java -version` and `javac -version`)
- **Node.js 18+** (`node -v` and `npm -v`)

---

## 2. How to Run (Takes 60 Seconds!)

### Step 1: Start the Java Backend (Port 8080)
- **Windows:** Double-click `backend/run.bat` (or run in terminal):
  ```bash
  cd backend
  mkdir out
  javac -d out src/*.java
  java -cp out Server
  ```
- **Mac / Linux:**
  ```bash
  cd backend
  chmod +x run.sh
  ./run.sh
  ```
You will see: `VM-Sim Java Backend running on http://localhost:8080`

### Step 2: Start the React Frontend (Port 5173)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser!

---

## 3. Project Structure (Short & Easy to Explain in Viva)

### Backend (`backend/src/` — Zero External Libraries!)
1. **`Server.java`** (~90 lines) — Uses Java's built-in `HttpServer` to expose `/api/health`, `/api/simulate`, and `/api/compare` with CORS support.
2. **`VirtualMemoryEngine.java`** (~260 lines) — Implements all Operating Systems concepts:
   - **Address Translation:** `pageNumber = virtualAddress / pageSize`, `offset = virtualAddress % pageSize`, `physicalAddress = frameNumber * pageSize + offset`.
   - **TLB Cache:** Uses `LinkedHashMap` (LRU eviction) and invalidates victim pages on page replacement.
   - **Page Table:** Uses `TreeMap` tracking `frame`, `valid` (Valid/Invalid bit), and `refBit` (Reference bit).
   - **Page Replacement Policies:**
     - **FIFO:** `Queue<Integer>` evicts the oldest loaded frame.
     - **LRU:** Tracks `lastUsed[frame]` and evicts the frame with the smallest timestamp.
     - **OPT:** Looks ahead in `pages[]` and evicts the page used farthest in the future (or never again).
     - **CLOCK (Second-Chance):** Circular `clockHand` scans `refBits[]`; clears `1 -> 0` for a second chance, evicts the first `0`.
   - **Effective Access Time (EAT):**
     - Memory EAT (TLB + RAM): `h * (t_tlb + t_mem) + (1 - h) * (t_tlb + 2 * t_mem)`
     - Demand Paging EAT: `(1 - p) * (EAT_mem / 1000) + p * t_fault`
   - **Belady's Anomaly & Thrashing:** Sweeps frame counts `1..N` across all 4 algorithms to automatically flag when adding frames increases page faults, and alerts when fault rate indicates thrashing.
3. **`Models.java`** — Clean Java POJOs representing requests, steps, page table entries, TLB entries, and comparison results.
4. **`JsonUtil.java`** — Minimal zero-dependency JSON parser and serializer.

### Frontend (`frontend/src/`)
1. **`App.jsx`** — Main dashboard, state management, KPI strip, and auto-play controls.
2. **`components/ConfigPanel.jsx`** — Workload presets, input mode switcher, algorithm selector, and timing controls.
3. **`components/MemoryVisualizer.jsx`** — Visual Address Translation Pipeline, Physical RAM Frames (with Clock Hand pointer), TLB Cache, and Page Table.
4. **`components/StepTable.jsx`** — Complete clickable step-by-step execution log.
5. **`components/ComparisonCharts.jsx`** — Recharts Bar Chart (Faults vs. Hits) + Belady's Anomaly Multi-Line Chart + Benchmark Table.

---

## 4. Great Demo Scenarios for Your Presentation
1. **Belady's Anomaly Demo:** Click the **Belady's Anomaly (FIFO)** preset (`1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`) and open the **Benchmark & Belady's Anomaly** tab — the chart proves FIFO rises from **9 faults (3 frames)** to **10 faults (4 frames)** while LRU and OPT stay monotonic!
2. **Clock Hand Demo:** Select **CLOCK** and click **Auto Play** to watch the circular `← HAND` pointer clear `R=1` bits to `R=0` (second chance) before evicting!
3. **Address Translation Demo:** Click **Virtual Addresses (4KB)** preset to show exact `Virtual Address -> Page # + Offset -> Physical Address` conversion live!
