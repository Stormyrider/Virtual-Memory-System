import React from 'react';
import {
  Cpu,
  Database,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Zap,
} from 'lucide-react';

export default function MemoryVisualizer({
  result,
  stepIdx,
  setStepIdx,
  playing,
  setPlaying,
}) {
  const step = result.steps[stepIdx];
  const isClock = result.algorithm === 'CLOCK';

  return (
    <div>
      {/* Playback Controls & Clickable Step Timeline */}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="playback-bar">
          <div className="btn-group">
            <button
              className="icon-btn"
              onClick={() => { setPlaying(false); setStepIdx(0); }}
              title="Reset to Step 1"
            >
              <RotateCcw size={15} /> Reset
            </button>
            <button
              className="icon-btn"
              onClick={() => { setPlaying(false); setStepIdx(Math.max(0, stepIdx - 1)); }}
              disabled={stepIdx === 0}
            >
              <SkipBack size={15} /> Prev
            </button>
            <button
              className="icon-btn accent"
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Pause' : 'Auto Play'}
            </button>
            <button
              className="icon-btn"
              onClick={() => {
                setPlaying(false);
                setStepIdx(Math.min(result.steps.length - 1, stepIdx + 1));
              }}
              disabled={stepIdx === result.steps.length - 1}
            >
              Next <SkipForward size={15} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge cyan">
              Step {step.step} / {result.steps.length}
            </span>
            <span className={`badge ${step.pageHit ? 'green' : 'red'}`}>
              {step.pageHit ? 'PAGE HIT' : 'PAGE FAULT'}
            </span>
            {result.tlbCapacity > 0 && (
              <span className={`badge ${step.tlbHit ? 'green' : 'amber'}`}>
                {step.tlbHit ? 'TLB HIT' : 'TLB MISS'}
              </span>
            )}
          </div>
        </div>

        {/* Clickable Reference String Timeline */}
        <div className="timeline">
          {result.steps.map((s, idx) => (
            <button
              key={s.step}
              className={`step-chip ${s.pageHit ? 'hit' : 'fault'} ${idx === stepIdx ? 'current' : ''}`}
              onClick={() => { setPlaying(false); setStepIdx(idx); }}
              title={`Step ${s.step}: Page ${s.pageNumber} (${s.pageHit ? 'Hit' : 'Fault'})`}
            >
              P{s.pageNumber}
            </button>
          ))}
        </div>

        {/* Live Action Explanation */}
        <div className={`alert ${step.pageHit ? 'ok' : 'warn'}`} style={{ marginTop: 0 }}>
          <Zap size={16} />
          <span>{step.action}</span>
        </div>
      </section>

      {/* Address Translation Pipeline */}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">
          <div className="card-title-left">
            <Cpu size={18} color="#22d3ee" />
            <span>Logical-to-Physical Address Translation Pipeline</span>
          </div>
          <span className="badge slate">Page Size: {result.pageSize} B</span>
        </div>

        <div className="pipeline">
          <div className="pipe-box">
            <div className="pipe-label">1. Virtual Address</div>
            <div className="pipe-val">{step.virtualAddress}</div>
            <div className="pipe-sub">0x{step.virtualAddress.toString(16).toUpperCase()}</div>
          </div>

          <div className="pipe-box">
            <div className="pipe-label">2. Split (VA / Size)</div>
            <div className="pipe-val">Page {step.pageNumber}</div>
            <div className="pipe-sub">Offset: {step.offset} B</div>
          </div>

          <div className={`pipe-box ${step.tlbHit ? 'highlight-hit' : ''}`}>
            <div className="pipe-label">3. TLB Cache Lookup</div>
            <div className="pipe-val">
              {result.tlbCapacity === 0 ? 'DISABLED' : step.tlbHit ? 'TLB HIT' : 'TLB MISS'}
            </div>
            <div className="pipe-sub">
              {step.tlbHit ? `Fast -> Frame ${step.frameNumber}` : 'Check Page Table'}
            </div>
          </div>

          <div className={`pipe-box ${step.pageHit ? 'highlight-hit' : 'highlight-fault'}`}>
            <div className="pipe-label">4. Page Table (V/I Bit)</div>
            <div className="pipe-val">{step.pageHit ? 'VALID (1)' : 'FAULT -> LOAD'}</div>
            <div className="pipe-sub">
              {step.victimPage !== -1 ? `Evicted Page ${step.victimPage}` : `Frame ${step.frameNumber}`}
            </div>
          </div>

          <div className="pipe-box highlight-hit">
            <div className="pipe-label">5. Physical Address</div>
            <div className="pipe-val">{step.physicalAddress}</div>
            <div className="pipe-sub">
              F{step.frameNumber} × {result.pageSize} + {step.offset}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Live Hardware State: RAM Frames | TLB | Page Table */}
      <div className="hw-grid">
        {/* Physical RAM Frames */}
        <section className="card">
          <div className="card-title">
            <div className="card-title-left">
              <Database size={17} color="#22d3ee" />
              <span>Physical RAM Frames ({result.frames})</span>
            </div>
            {isClock && <span className="badge cyan">Clock Hand: F{step.clockHand}</span>}
          </div>

          <div className="frame-list">
            {step.frameSnapshot.map((pg, fIdx) => {
              const isCurrent = fIdx === step.frameNumber;
              const isHand = isClock && fIdx === step.clockHand;
              return (
                <div
                  key={fIdx}
                  className={`frame-slot ${isCurrent ? 'active-frame' : ''}`}
                >
                  <div>
                    <strong style={{ color: '#22d3ee' }}>Frame {fIdx}</strong>
                    {isHand && (
                      <span className="badge amber" style={{ marginLeft: 8 }}>
                        ← HAND
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {pg === -1 ? (
                      <span className="badge slate">EMPTY</span>
                    ) : (
                      <>
                        <span className="badge cyan">Page {pg}</span>
                        {isClock && (
                          <span className={`badge ${step.refBitsSnapshot[fIdx] === 1 ? 'green' : 'slate'}`}>
                            R={step.refBitsSnapshot[fIdx]}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* TLB Associative Cache */}
        <section className="card">
          <div className="card-title">
            <div className="card-title-left">
              <Zap size={17} color="#f59e0b" />
              <span>TLB Cache (Cap: {result.tlbCapacity})</span>
            </div>
            <span className="badge amber">LRU Policy</span>
          </div>

          {result.tlbCapacity === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.84rem' }}>
              TLB is disabled (capacity = 0). Every memory access requires a Page Table lookup in RAM.
            </p>
          ) : step.tlbSnapshot.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.84rem' }}>TLB is currently empty.</p>
          ) : (
            <div className="frame-list">
              {step.tlbSnapshot.map((entry, idx) => (
                <div
                  key={entry.page}
                  className={`frame-slot ${entry.page === step.pageNumber ? 'active-frame' : ''}`}
                >
                  <span>Slot {idx}</span>
                  <span>
                    Page <strong>{entry.page}</strong> → Frame{' '}
                    <strong style={{ color: '#10b981' }}>{entry.frame}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Page Table */}
        <section className="card">
          <div className="card-title">
            <div className="card-title-left">
              <Layers size={17} color="#818cf8" />
              <span>Page Table (Valid / Invalid Bits)</span>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Page #</th>
                  <th>Frame #</th>
                  <th>Valid Bit</th>
                  <th>Ref Bit</th>
                </tr>
              </thead>
              <tbody>
                {step.pageTableSnapshot.map((pte) => (
                  <tr
                    key={pte.page}
                    className={pte.page === step.pageNumber ? 'selected-row' : ''}
                  >
                    <td>P{pte.page}</td>
                    <td>{pte.valid ? `F${pte.frame}` : '—'}</td>
                    <td>
                      <span className={`badge ${pte.valid ? 'green' : 'red'}`}>
                        {pte.valid ? 'V (1)' : 'I (0)'}
                      </span>
                    </td>
                    <td>{pte.refBit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
