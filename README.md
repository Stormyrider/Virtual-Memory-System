# Virtual Memory Simulator

**An interactive, full-stack Operating Systems learning tool that visualizes demand paging, address translation, TLB caching, page replacement, Belady's Anomaly, and thrashing, one memory reference at a time.**

![Java 17+](https://img.shields.io/badge/Java-17%2B-ED8B00?logo=openjdk&logoColor=white)
![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-Dev%20Server-646CFF?logo=vite&logoColor=white)
![Backend dependencies: none](https://img.shields.io/badge/Backend%20Dependencies-None-brightgreen)

---

## Table of Contents

- [Overview](#overview)
  - [Concepts Covered](#concepts-covered)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
  - [High-Level Design](#high-level-design)
  - [Components](#components)
  - [Memory Reference Lifecycle](#memory-reference-lifecycle)
  - [Worked Example](#worked-example)
  - [Design Decisions](#design-decisions)
- [Page Replacement Algorithms](#page-replacement-algorithms)
- [Performance Metrics and Formulas](#performance-metrics-and-formulas)
- [Getting Started](#getting-started)
- [Using the Simulator](#using-the-simulator)
- [Built-In Workload Presets](#built-in-workload-presets)
- [Configuration Reference](#configuration-reference)
- [REST API Reference](#rest-api-reference)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)

---

## Overview

Virtual memory lets every process behave as if it owns a large, private address space, even though physical RAM is small and shared. The machinery behind that illusion, including page tables, the Translation Lookaside Buffer (TLB), demand paging, and page replacement, operates behind the scenes. That makes it hard to understand from static textbook diagrams alone.

**Virtual Memory Simulator** makes that machinery visible. It models a complete paging subsystem and lets you step through every memory reference to see how a virtual address is decoded, whether the TLB or the page table resolves it, when a page fault occurs, which frame is evicted, and what each decision costs in Effective Access Time (EAT). It can also run FIFO, LRU, OPT, and CLOCK on the same reference string, so the differences between replacement policies are measured rather than memorized.

The project is built for **students** learning how operating systems manage memory and for **instructors** who want a live, interactive way to teach it.

### Concepts Covered

| Concept | What it is | How the simulator shows it |
| :--- | :--- | :--- |
| **Demand paging** | Pages are brought into RAM only when they are first referenced. | Page faults load pages into free frames or evict a victim. |
| **Address translation** | A page table maps virtual addresses to physical addresses. | A five-stage pipeline view splits the address, checks the TLB and page table, and resolves the physical address. |
| **TLB caching** | A small cache holds recent page-to-frame translations. | LRU-ordered TLB slots and a TLB hit ratio. |
| **Page replacement** | A policy chooses which page to evict when no frame is free. | FIFO, LRU, OPT, and CLOCK, run individually or side by side. |
| **Belady's Anomaly** | For some policies, adding frames can increase page faults. | An automatic frame-count sweep with a plotted curve and anomaly alert. |
| **Thrashing** | Excessive paging that occurs when the working set does not fit in the available frames. | A thrashing-risk alert when fault rates spike. |

---

## Key Features

- **Live hardware visualization.** Inspect physical RAM frames, LRU-ordered TLB slots, page table valid/invalid bits, and CLOCK reference bits at every step.
- **Five-stage translation pipeline.** Watch a virtual address split into a page number and byte offset, pass through the TLB and page table checks, and resolve to a physical RAM address.
- **Step-by-step playback.** Replay a run with playback controls, or jump to any step from the clickable execution trace.
- **Multi-algorithm benchmarking.** Run FIFO, LRU, OPT, and CLOCK on the same reference string and compare fault counts, hit ratios, and EAT.
- **Anomaly and stress analysis.** Sweep frame counts to plot and flag Belady's Anomaly, and detect thrashing risk when fault rates spike.
- **Two input modes.** Supply direct page numbers or raw virtual byte addresses.
- **Configurable memory model.** Adjust frames (1 to 16), page size (256 B to 4096 B), TLB capacity (0 to 16), the replacement policy, and memory latency parameters.
- **One-click presets.** Load classic scenarios instantly: the textbook workload, Belady's Anomaly, thrashing, and 4 KB virtual addresses.
- **Zero-dependency backend.** Built on the JDK's `HttpServer` with a custom JSON parser, so it compiles with plain `javac` and needs no frameworks.

---

## System Architecture

### High-Level Design

The simulator follows a client-server architecture. A React dashboard handles configuration, playback, and visualization, while a lightweight Java HTTP server runs the simulation engine. The dashboard sends a workload to the backend as JSON, and the backend replies with the complete execution trace (one snapshot per memory reference) together with the computed metrics.

```text
┌───────────────────────────────┐                                  ┌───────────────────────────────────┐
│     React + Vite Frontend     │     Workload & configuration     │      Java HttpServer Backend      │
│        (localhost:5173)       │ ───────────────────────────────▶ │          (localhost:8080)         │
│                               │ ◀─────────────────────────────── │                                   │
│ • Workload config & presets   │     Step snapshots & metrics     │ • Server.java (REST endpoints)    │
│ • Interactive step playback   │                                  │ • VirtualMemoryEngine.java        │
│ • Recharts visualizations     │                                  │ • Models.java, JsonUtil.java      │
│ • KPI cards & step trace      │                                  │ • Zero external dependencies      │
└───────────────────────────────┘                                  └───────────────────────────────────┘
```

| Layer | Technology |
| :--- | :--- |
| **Backend** | Java 17+, the JDK's built-in `HttpServer`, and a custom JSON parser and serializer (no third-party libraries) |
| **Frontend** | React, Vite, and Recharts |
| **Communication** | REST over HTTP with JSON payloads |

### Components

**Backend** (`backend/src`)

| Component | Responsibility |
| :--- | :--- |
| `Server.java` | HTTP layer. Runs the JDK `HttpServer` on port 8080 and exposes `/api/health`, `/api/simulate`, and `/api/compare`. |
| `VirtualMemoryEngine.java` | Simulation core. Implements demand paging, the LRU-managed TLB, the FIFO, LRU, OPT, and CLOCK policies, snapshot generation, EAT calculations, Belady frame sweeps, and thrashing detection. |
| `Models.java` | Data layer. Defines the request, step-snapshot, and result models. |
| `JsonUtil.java` | Serialization layer. A custom JSON parser and serializer that keeps the backend dependency-free. |

**Frontend** (`frontend/src`)

| Component | Responsibility |
| :--- | :--- |
| `main.jsx` | Entry point that mounts the React application. |
| `App.jsx` | Top-level dashboard: application state, playback timer, KPI cards, and tab navigation. |
| `api.js` | REST client that communicates with the Java backend. |
| `ConfigPanel.jsx` | Workload controls, timing inputs, and one-click presets. |
| `MemoryVisualizer.jsx` | Five-stage translation pipeline, RAM frames, TLB, and page table views. |
| `StepTable.jsx` | Clickable step-by-step execution trace. |
| `ComparisonCharts.jsx` | Algorithm comparison bar chart and Belady's Anomaly line chart. |

### Memory Reference Lifecycle

For every reference in the workload, `VirtualMemoryEngine` executes the cycle below and records an immutable snapshot of RAM, the TLB, and the page table, so every step can be replayed in the dashboard.

```mermaid
flowchart TD
    A([Memory reference]) --> B{Input mode}
    B -->|Virtual address| C["Decode address<br/>page = VA ÷ page size<br/>offset = VA mod page size"]
    B -->|Page number| D["Use reference as page number"]
    C --> E{"TLB hit?"}
    D --> E
    E -->|Yes| F["Refresh entry<br/>(LRU order)"]
    E -->|No| G{"Page table<br/>valid bit = 1?"}
    G -->|"Yes (page hit)"| H["Install translation in TLB"]
    G -->|"No (page fault)"| I{"Free frame<br/>available?"}
    I -->|Yes| J["Load page into free frame"]
    I -->|No| K["Select victim with active policy<br/>(FIFO, LRU, OPT, or CLOCK)<br/>Invalidate it in page table and TLB"]
    K --> J
    J --> H
    F --> L["Compute physical address<br/>PA = frame × page size + offset"]
    H --> L
    L --> M[("Record snapshot<br/>RAM, TLB, page table")]
```

The engine processes each reference in four stages:

1. **Address decoding.** In virtual-address mode, each address is split into $\text{Page Number} = \lfloor \text{VA} / \text{Page Size} \rfloor$ and $\text{Offset} = \text{VA} \bmod \text{Page Size}$. In page-number mode, the reference is used directly as the page number.
2. **TLB lookup.** The LRU-managed TLB is checked first. A hit refreshes the entry. A miss continues to the page table.
3. **Page table check and replacement.** If the page's **Valid** bit is `1`, the access is a **page hit**. If it is `0`, a **page fault** occurs: the page is loaded into a free frame, or a victim frame is chosen by the active algorithm and invalidated in both the page table and the TLB.
4. **Snapshot capture.** The engine computes $\text{Physical Address} = \text{Frame} \times \text{Page Size} + \text{Offset}$ and records an immutable snapshot of RAM, the TLB, and the page table.

After the whole reference string has been processed, the backend calculates the hit ratio, fault rate, TLB hit ratio, memory EAT, demand paging EAT, thrashing warnings, and a multi-frame Belady curve.

### Worked Example

An illustrative translation with a 4 KB page size and a reference to virtual address `8200`:

- Page number = ⌊8200 / 4096⌋ = **2**
- Offset = 8200 mod 4096 = **8**
- If page 2 is resident in frame **5**, the physical address is 5 × 4096 + 8 = **20488**

### Design Decisions

- **Zero-dependency backend.** The HTTP layer, simulation engine, and JSON handling rely only on the JDK, so the project compiles with plain `javac` and needs no build tool or framework.
- **Immutable step snapshots.** Recording the full state after every reference makes step-by-step replay accurate and lets any step be inspected on its own.
- **Logic in the backend, presentation in the frontend.** Simulation, replacement policies, and metric calculations live in the Java engine. The React client focuses on configuration, playback, and visualization.
- **Like-for-like benchmarking.** `/api/compare` runs FIFO, LRU, OPT, and CLOCK against the same reference string, so differences in results come from the policy and not from the input.

---

## Page Replacement Algorithms

| Algorithm | Full Name | Replacement Strategy | Key Characteristics |
| :--- | :--- | :--- | :--- |
| **FIFO** | First-In, First-Out | Evicts the page that has been in RAM the longest (queue order). | Simple baseline. Ignores usage patterns and is susceptible to Belady's Anomaly. |
| **LRU** | Least Recently Used | Evicts the page that has gone unused for the longest time. | Exploits temporal locality and is immune to Belady's Anomaly. Also manages the simulator's TLB. |
| **OPT** | Optimal (Belady's Algorithm) | Evicts the page that will not be referenced for the longest time in the future. | Theoretical lower bound on page faults. Used as a benchmark for practical algorithms. |
| **CLOCK** | Clock / Second-Chance | Scans frames circularly with a clock hand and a reference bit (`R`). A page with `R = 1` gets a second chance (`R` is reset to `0`), and the first frame with `R = 0` is evicted. | Low-overhead approximation of LRU that is widely used in real operating systems. |

> **Note:** OPT needs knowledge of future references, so it cannot be implemented in a real operating system. The simulator can run it because the full reference string is known in advance.

---

## Performance Metrics and Formulas

Each run reports the hit ratio, fault rate, TLB hit ratio, memory EAT, and demand paging EAT. Effective Access Time is computed in two layers: first the cost of a memory access given the TLB behavior, then the overall cost once page faults are included.

**Memory Effective Access Time** (in ns):

$$
\text{EAT}_{\text{mem}} = h\,(t_{\text{tlb}} + t_{\text{mem}}) + (1 - h)\,(t_{\text{tlb}} + 2\,t_{\text{mem}})
$$

**Demand Paging Effective Access Time** (in µs):

$$
\text{EAT}_{\text{total}} = (1 - p)\left(\frac{\text{EAT}_{\text{mem}}}{1000}\right) + p \cdot t_{\text{fault}}
$$

Where:

- $h$ is the TLB hit ratio
- $p$ is the page fault probability
- $t_{\text{tlb}}$ is the TLB lookup time
- $t_{\text{mem}}$ is the main memory access time
- $t_{\text{fault}}$ is the disk page-fault service time

---

## Getting Started

### Prerequisites

| Tool | Version | Verify with |
| :--- | :--- | :--- |
| **Java Development Kit (JDK)** | 17 or higher | `java -version` and `javac -version` |
| **Node.js and npm** | Node.js 18 or higher | `node -v` and `npm -v` |

### 1. Clone the Repository

```bash
git clone https://github.com/Ahmed6517/Virtual-Memory-Simulator.git
cd Virtual-Memory-Simulator
```

### 2. Start the Java Backend

Open a terminal in the project root and run the command for your platform.

**Windows (PowerShell or Command Prompt)**

```powershell
cd backend
.\run.bat
```

**macOS / Linux (or a manual build on any OS)**

```bash
cd backend
mkdir -p out
javac -d out src/*.java
java -cp out Server
```

Wait until the terminal confirms that the server is listening on `http://localhost:8080`, and keep this terminal running. To confirm the engine is online, you can call the health endpoint from another terminal:

```bash
curl http://localhost:8080/api/health
```

### 3. Start the React Frontend

Open a **second terminal** in the project root:

```bash
cd frontend
npm install   # first-time setup only
npm run dev
```

### 4. Open the Simulator

Visit **http://localhost:5173** in your browser. The app connects to the Java backend automatically and runs the default workload.

---

## Using the Simulator

1. **Choose a workload.** Pick a preset, or configure your own in the configuration panel: input mode, reference string or addresses, frames, page size, TLB capacity, replacement policy, and latency parameters.
2. **Run the simulation.** The dashboard displays the execution trace and summary KPI cards.
3. **Step through the run.** Use the playback controls, or click any row in the trace table to jump to that step. Watch the RAM frames, TLB, and page table update.
4. **Compare policies.** Open the comparison charts to benchmark FIFO, LRU, OPT, and CLOCK side by side and to inspect the Belady's Anomaly frame sweep.

---

## Built-In Workload Presets

Use the one-click presets in the configuration panel to demonstrate core OS concepts immediately.

| Preset | Workload | What it demonstrates |
| :--- | :--- | :--- |
| **Textbook Classic** | `7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2` (13 references) | How LRU, OPT, and CLOCK outperform FIFO. |
| **Belady's Anomaly** | `1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5` | FIFO page faults rise from 9 to 10 when frames increase from 3 to 4. |
| **Thrashing Stress Test** | High working-set pressure with too few frames | Triggers the thrashing-risk alert. |
| **Virtual Addresses (4KB)** | Raw byte addresses with 4 KB pages | Page-number division, byte offset calculation, and physical address reconstruction. |

---

## Configuration Reference

| Parameter | Range / Options | Description |
| :--- | :--- | :--- |
| **Input mode** | Page numbers or virtual addresses | Supply the reference string as direct page numbers, or as raw virtual byte addresses to be decoded. |
| **Frames** | 1 to 16 | Number of physical RAM frames. |
| **Page size** | 256 B to 4096 B | Used to decode virtual addresses and rebuild physical addresses. |
| **TLB capacity** | 0 to 16 | Number of entries in the LRU-managed TLB. |
| **Replacement policy** | FIFO, LRU, OPT, CLOCK | Policy used for a single simulation. The comparison view evaluates all four. |
| **Latency parameters** | Configurable | TLB lookup time, main memory access time, and page-fault service time, used in the EAT calculations. |

---

## REST API Reference

The backend listens on `http://localhost:8080`. Request and response bodies are JSON, and their structure is defined in `Models.java`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Checks whether the Java simulation engine is online. |
| `POST` | `/api/simulate` | Runs a step-by-step simulation for the selected algorithm and returns all RAM, TLB, and page table snapshots along with EAT metrics. |
| `POST` | `/api/compare` | Benchmarks FIFO, LRU, OPT, and CLOCK side by side and returns Belady frame-sweep data and anomaly alerts. |

---

## Project Structure

```text
Virtual-Memory-Simulator/
├── backend/
│   ├── src/
│   │   ├── Server.java                 # REST API on the JDK HttpServer (port 8080)
│   │   ├── VirtualMemoryEngine.java    # Paging, TLB, replacement policies, EAT, Belady analysis
│   │   ├── Models.java                 # Request, step-snapshot, and result models
│   │   └── JsonUtil.java               # Dependency-free JSON parser and serializer
│   └── run.bat                         # Windows build-and-launch script
├── frontend/
│   ├── src/
│   │   ├── main.jsx                    # React entry point
│   │   ├── App.jsx                     # Dashboard state, playback timer, KPI cards, tabs
│   │   ├── api.js                      # REST client for the Java backend
│   │   ├── index.css                   # Global styles and theme
│   │   └── components/
│   │       ├── ConfigPanel.jsx         # Workload controls, timing inputs, presets
│   │       ├── MemoryVisualizer.jsx    # Pipeline, RAM frames, TLB, page table views
│   │       ├── StepTable.jsx           # Clickable execution trace
│   │       └── ComparisonCharts.jsx    # Algorithm comparison and Belady charts
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Troubleshooting

| Problem | Solution |
| :--- | :--- |
| `java` or `javac` is not recognized | Install a full JDK 17 or higher (a JRE alone does not include `javac`) and make sure it is on your `PATH`. Confirm with `javac -version`. |
| The backend fails to start because port 8080 is in use | Another process is using the port. Stop it, then start the backend again. |
| The dashboard loads but shows no data or a connection error | Confirm the backend is running and that `curl http://localhost:8080/api/health` responds, then reload the page. |
| `npm install` or `npm run dev` fails | Check that Node.js is version 18 or newer (`node -v`) and that you are running the command inside the `frontend` directory. |
