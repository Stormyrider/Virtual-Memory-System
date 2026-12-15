import React from 'react';
import { ListChecks } from 'lucide-react';

export default function StepTable({ result, stepIdx, onSelectStep }) {
  return (
    <section className="card">
      <div className="card-title">
        <div className="card-title-left">
          <ListChecks size={18} color="#22d3ee" />
          <span>Step-by-Step Demand Paging Execution Log ({result.algorithm})</span>
        </div>
        <span className="badge slate">Click any row to inspect hardware state</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Step</th>
              <th>Virtual Addr</th>
              <th>Page #</th>
              <th>Offset</th>
              <th>Physical Addr</th>
              <th>TLB</th>
              <th>Status</th>
              <th>Evicted</th>
              <th>RAM Frames</th>
            </tr>
          </thead>
          <tbody>
            {result.steps.map((s, idx) => (
              <tr
                key={s.step}
                className={`clickable ${idx === stepIdx ? 'selected-row' : ''}`}
                onClick={() => onSelectStep(idx)}
              >
                <td>#{s.step}</td>
                <td>{s.virtualAddress}</td>
                <td>P{s.pageNumber}</td>
                <td>{s.offset}</td>
                <td>{s.physicalAddress}</td>
                <td>
                  {result.tlbCapacity === 0 ? (
                    <span className="badge slate">OFF</span>
                  ) : (
                    <span className={`badge ${s.tlbHit ? 'green' : 'amber'}`}>
                      {s.tlbHit ? 'HIT' : 'MISS'}
                    </span>
                  )}
                </td>
                <td>
                  <span className={`badge ${s.pageHit ? 'green' : 'red'}`}>
                    {s.pageHit ? 'HIT' : 'FAULT'}
                  </span>
                </td>
                <td>
                  {s.victimPage === -1 ? (
                    <span style={{ color: '#64748b' }}>—</span>
                  ) : (
                    <span className="badge red">P{s.victimPage}</span>
                  )}
                </td>
                <td>
                  [{s.frameSnapshot.map((p) => (p === -1 ? '·' : `P${p}`)).join(' | ')}]
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
