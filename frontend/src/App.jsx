import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Cpu,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import { checkBackendHealth, runComparison, runSimulation } from './api';
import ConfigPanel from './components/ConfigPanel';
import MemoryVisualizer from './components/MemoryVisualizer';
import StepTable from './components/StepTable';
import ComparisonCharts from './components/ComparisonCharts';

const INITIAL_CONFIG = {
  refText: '7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2',
  frames: 3,
  pageSize: 4096,
  tlbCapacity: 2,
  addressMode: false,
  algorithm: 'LRU',
  tlbTimeNs: 20,
  memTimeNs: 100,
  faultTimeUs: 8000,
};

export default function App() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [backendOnline, setBackendOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('sim');
  const [result, setResult] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Check Java backend status on startup and run initial simulation
  useEffect(() => {
    checkBackendHealth().then((ok) => {
      setBackendOnline(ok);
      if (ok) handleRun(INITIAL_CONFIG);
    });
  }, []);

  // Auto-play timer for step-by-step visualization
  useEffect(() => {
    if (!playing || !result) return;
    if (stepIdx >= result.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIdx((i) => i + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, result]);

  const parseReferences = (text) => {
    const tokens = text
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) throw new Error('Reference string cannot be empty.');
    const nums = tokens.map((t) => {
      const n = Number(t);
      if (!Number.isInteger(n) || n < 0) {
        throw new Error(`Invalid reference "${t}". Use non-negative integers only.`);
      }
      return n;
    });
    return nums;
  };

  const handleRun = async (cfg = config) => {
    setError('');
    setPlaying(false);
    setLoading(true);
    try {
      const payload = {
        references: parseReferences(cfg.refText),
        addressMode: cfg.addressMode,
        frames: cfg.frames,
        pageSize: cfg.pageSize,
        tlbCapacity: cfg.tlbCapacity,
        algorithm: cfg.algorithm,
        tlbTimeNs: cfg.tlbTimeNs,
        memTimeNs: cfg.memTimeNs,
        faultTimeUs: cfg.faultTimeUs,
      };
      const [simRes, cmpRes] = await Promise.all([
        runSimulation(payload),
        runComparison(payload),
      ]);
      setBackendOnline(true);
      setResult(simRes);
      setComparison(cmpRes);
      setStepIdx(0);
    } catch (err) {
      setError(
        err.message.includes('fetch')
          ? 'Cannot reach Java backend at http://localhost:8080. Start backend/run.bat (Windows) or backend/run.sh (Mac/Linux) first.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '16px 0 20px',
          marginBottom: '16px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {/* Custom Virtual-to-Physical Page Mapping Logo */}
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Virtual Memory Simulator Logo"
            style={{ flexShrink: 0 }}
          >
            <rect
              x="1.5"
              y="1.5"
              width="41"
              height="41"
              rx="10"
              fill="#0f172a"
              stroke="#334155"
              strokeWidth="1.5"
            />
            {/* Virtual Pages (top-left) */}
            <rect
              x="9"
              y="9"
              width="11"
              height="18"
              rx="2"
              fill="#1e293b"
              stroke="#38bdf8"
              strokeWidth="1.6"
            />
            <line x1="12" y1="14" x2="17" y2="14" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="12" y1="18" x2="17" y2="18" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="12" y1="22" x2="16" y2="22" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />

            {/* Physical Frames (bottom-right) */}
            <rect
              x="24"
              y="17"
              width="11"
              height="18"
              rx="2"
              fill="#1e293b"
              stroke="#e2e8f0"
              strokeWidth="1.6"
            />
            <line x1="27" y1="22" x2="32" y2="22" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="27" y1="26" x2="32" y2="26" stroke="#38bdf8" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="27" y1="30" x2="32" y2="30" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />

            {/* Translation Mapping Lines */}
            <path
              d="M20 13H29.5V17"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14.5 27V31H24"
              stroke="#475569"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div>
            <h1
              style={{
                margin: 0,
                fontSize: '1.35rem',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#f8fafc',
                lineHeight: 1.2,
              }}
            >
              Virtual Memory Simulator
            </h1>
            <p
              style={{
                margin: '3px 0 0',
                fontSize: '0.85rem',
                color: '#94a3b8',
              }}
            >
              Demand Paging &amp; TLB Simulator — Operating Systems
            </p>
          </div>
        </div>
      </header>

      {/* Configuration Panel */}
      <ConfigPanel
        config={config}
        setConfig={setConfig}
        onRun={() => handleRun(config)}
        loading={loading}
      />

      {error && (
        <div className="alert error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Results Area */}
      {result && (
        <>
          {/* Thrashing Status Banner */}
          <div className={`alert ${result.thrashingRisk ? 'warn' : 'ok'}`}>
            {result.thrashingRisk ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}
            <span>{result.thrashingMessage}</span>
          </div>

          {/* Navigation Tabs */}
          <nav className="tabs">
            <button
              className={`tab-btn ${activeTab === 'sim' ? 'active' : ''}`}
              onClick={() => setActiveTab('sim')}
            >
              <Activity size={16} /> Live Visualizer
            </button>
            <button
              className={`tab-btn ${activeTab === 'log' ? 'active' : ''}`}
              onClick={() => setActiveTab('log')}
            >
              <ListChecks size={16} /> Execution Log ({result.steps.length})
            </button>
            <button
              className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`}
              onClick={() => setActiveTab('compare')}
            >
              <BarChart3 size={16} /> Benchmark &amp; Belady&apos;s Anomaly
            </button>
          </nav>

          {/* KPI Summary Strip */}
          <section className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Page Faults ({result.algorithm})</div>
              <div className="kpi-value" style={{ color: '#fda4af' }}>
                {result.pageFaults}
              </div>
              <div className="kpi-sub">Fault Rate: {result.faultRate}%</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Page Hits</div>
              <div className="kpi-value" style={{ color: '#6ee7b7' }}>
                {result.pageHits}
              </div>
              <div className="kpi-sub">Hit Ratio: {result.hitRatio}%</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">TLB Hit Ratio</div>
              <div className="kpi-value" style={{ color: '#fcd34d' }}>
                {result.tlbHitRatio}%
              </div>
              <div className="kpi-sub">
                {result.tlbHits} Hits / {result.tlbMisses} Misses
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Memory EAT (TLB+RAM)</div>
              <div className="kpi-value" style={{ color: '#67e8f9' }}>
                {result.eatMemoryNs} ns
              </div>
              <div className="kpi-sub">Effective Access Time</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Demand Paging EAT</div>
              <div className="kpi-value" style={{ color: '#c4b5fd' }}>
                {result.eatTotalUs} µs
              </div>
              <div className="kpi-sub">Includes Disk Fault Overhead</div>
            </div>
          </section>

          {/* Tab Content */}
          {activeTab === 'sim' && (
            <MemoryVisualizer
              result={result}
              stepIdx={stepIdx}
              setStepIdx={setStepIdx}
              playing={playing}
              setPlaying={setPlaying}
            />
          )}

          {activeTab === 'log' && (
            <StepTable
              result={result}
              stepIdx={stepIdx}
              onSelectStep={(idx) => {
                setStepIdx(idx);
                setActiveTab('sim');
              }}
            />
          )}

          {activeTab === 'compare' && <ComparisonCharts comparison={comparison} />}
        </>
      )}

      <footer className="footer">
        <strong>VM-Sim</strong> — CSC203 Operating Systems (Fall 2026), UIT University • Team:
        Ahmed Ghazali, Ahmed Hassan, Abdul Ahad, Daniyal Ali
      </footer>
    </div>
  );
}
