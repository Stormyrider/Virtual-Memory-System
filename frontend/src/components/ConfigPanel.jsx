import React from 'react';
import { Play, Sliders, Sparkles } from 'lucide-react';

const PRESETS = [
  {
    label: 'Textbook Classic',
    refs: '7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2',
    frames: 3,
    pageSize: 4096,
    tlbCapacity: 2,
    addressMode: false,
    algorithm: 'LRU',
  },
  {
    label: "Belady's Anomaly (FIFO)",
    refs: '1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5',
    frames: 3,
    pageSize: 4096,
    tlbCapacity: 2,
    addressMode: false,
    algorithm: 'FIFO',
  },
  {
    label: 'Thrashing Stress Test',
    refs: '0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1, 2, 3',
    frames: 3,
    pageSize: 4096,
    tlbCapacity: 2,
    addressMode: false,
    algorithm: 'CLOCK',
  },
  {
    label: 'Virtual Addresses (4KB)',
    refs: '4100, 8250, 4120, 12300, 16400, 4105, 20500, 8260, 12310',
    frames: 3,
    pageSize: 4096,
    tlbCapacity: 2,
    addressMode: true,
    algorithm: 'OPT',
  },
];

const ALGOS = ['FIFO', 'LRU', 'OPT', 'CLOCK'];

export default function ConfigPanel({ config, setConfig, onRun, loading }) {
  const applyPreset = (p) => {
    setConfig((prev) => ({
      ...prev,
      refText: p.refs,
      frames: p.frames,
      pageSize: p.pageSize,
      tlbCapacity: p.tlbCapacity,
      addressMode: p.addressMode,
      algorithm: p.algorithm,
    }));
  };

  return (
    <section className="card">
      <div className="card-title">
        <div className="card-title-left">
          <Sliders size={18} color="#22d3ee" />
          <span>Interactive Workload Configuration</span>
        </div>
        <span className="badge cyan">
          {config.addressMode ? 'Virtual Address Mode' : 'Page Number Mode'}
        </span>
      </div>

      {/* Quick Presets */}
      <div className="presets-row">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="preset-btn"
            onClick={() => applyPreset(p)}
          >
            <Sparkles size={12} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            {p.label}
          </button>
        ))}
      </div>

      {/* Main Controls */}
      <div className="config-grid">
        <div className="field">
          <label>
            {config.addressMode
              ? 'Virtual Addresses (comma-separated bytes)'
              : 'Page Reference String (comma-separated)'}
          </label>
          <input
            type="text"
            value={config.refText}
            onChange={(e) => setConfig({ ...config, refText: e.target.value })}
            placeholder="e.g., 7, 0, 1, 2, 0, 3, 0, 4"
          />
        </div>

        <div className="field">
          <label>Physical Frames (1–16)</label>
          <input
            type="number"
            min={1}
            max={16}
            value={config.frames}
            onChange={(e) => setConfig({ ...config, frames: Number(e.target.value) })}
          />
        </div>

        <div className="field">
          <label>Page Size (Bytes)</label>
          <select
            value={config.pageSize}
            onChange={(e) => setConfig({ ...config, pageSize: Number(e.target.value) })}
          >
            <option value={256}>256 B</option>
            <option value={512}>512 B</option>
            <option value={1024}>1024 B (1 KB)</option>
            <option value={4096}>4096 B (4 KB)</option>
          </select>
        </div>

        <div className="field">
          <label>TLB Capacity (0–16)</label>
          <input
            type="number"
            min={0}
            max={16}
            value={config.tlbCapacity}
            onChange={(e) => setConfig({ ...config, tlbCapacity: Number(e.target.value) })}
          />
        </div>

        <div className="field">
          <label>Input Mode</label>
          <select
            value={config.addressMode ? 'addr' : 'page'}
            onChange={(e) => setConfig({ ...config, addressMode: e.target.value === 'addr' })}
          >
            <option value="page">Page Numbers</option>
            <option value="addr">Virtual Addresses</option>
          </select>
        </div>
      </div>

      {/* Algorithm Selector + EAT Timing + Run Button */}
      <div className="timing-grid">
        <div className="field">
          <label>Page Replacement Algorithm</label>
          <div className="algo-pills">
            {ALGOS.map((a) => (
              <button
                key={a}
                type="button"
                className={`algo-pill ${config.algorithm === a ? 'active' : ''}`}
                onClick={() => setConfig({ ...config, algorithm: a })}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>TLB Lookup / RAM Time (ns)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="number"
              min={1}
              value={config.tlbTimeNs}
              onChange={(e) => setConfig({ ...config, tlbTimeNs: Number(e.target.value) })}
              title="TLB lookup time in nanoseconds"
            />
            <input
              type="number"
              min={1}
              value={config.memTimeNs}
              onChange={(e) => setConfig({ ...config, memTimeNs: Number(e.target.value) })}
              title="RAM access time in nanoseconds"
            />
          </div>
        </div>

        <div className="field">
          <label>Page Fault Service Time (µs)</label>
          <input
            type="number"
            min={10}
            value={config.faultTimeUs}
            onChange={(e) => setConfig({ ...config, faultTimeUs: Number(e.target.value) })}
          />
        </div>

        <div>
          <button type="button" className="primary-btn" onClick={onRun} disabled={loading}>
            <Play size={16} />
            {loading ? 'Running Java Engine...' : 'Run Simulation'}
          </button>
        </div>
      </div>
    </section>
  );
}
