import React from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { AlertTriangle, BarChart3, CheckCircle2, TrendingUp } from 'lucide-react';

export default function ComparisonCharts({ comparison }) {
  if (!comparison) return null;

  const minFaults = Math.min(...comparison.summaries.map((s) => s.pageFaults));

  return (
    <div>
      {/* Belady's Anomaly Diagnostic Banner */}
      {comparison.beladyAlerts.length > 0 ? (
        comparison.beladyAlerts.map((alert, i) => (
          <div key={i} className="alert error" style={{ marginTop: 0, marginBottom: 14 }}>
            <AlertTriangle size={18} />
            <span>
              <strong>Belady&apos;s Anomaly Confirmed:</strong> {alert.message}
            </span>
          </div>
        ))
      ) : (
        <div className="alert ok" style={{ marginTop: 0, marginBottom: 14 }}>
          <CheckCircle2 size={18} />
          <span>
            No Belady&apos;s Anomaly detected on this reference string. Try the{' '}
            <strong>Belady&apos;s Anomaly (FIFO)</strong> preset to see FIFO faults jump from 9 to 10!
          </span>
        </div>
      )}

      {/* Side-by-Side Charts */}
      <div className="charts-grid">
        {/* Bar Chart: Faults vs Hits */}
        <section className="card">
          <div className="card-title">
            <div className="card-title-left">
              <BarChart3 size={18} color="#22d3ee" />
              <span>Algorithm Comparison: Page Faults vs. Hits</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={comparison.summaries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="algorithm" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.25)',
                    borderRadius: 10,
                  }}
                />
                <Legend />
                <Bar dataKey="pageFaults" name="Page Faults" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pageHits" name="Page Hits" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Line Chart: Belady's Anomaly Frame Sweep */}
        <section className="card">
          <div className="card-title">
            <div className="card-title-left">
              <TrendingUp size={18} color="#f59e0b" />
              <span>Belady&apos;s Anomaly Curve (Page Faults vs. Frames)</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <LineChart data={comparison.beladyCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="frames" stroke="#94a3b8" label={{ value: 'Frames', position: 'insideBottom', offset: -2, fill: '#94a3b8', fontSize: 12 }} />
                <YAxis stroke="#94a3b8" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.25)',
                    borderRadius: 10,
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="FIFO" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="LRU" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="OPT" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="CLOCK" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Benchmark Summary Table */}
      <section className="card">
        <div className="card-title">
          <div className="card-title-left">
            <BarChart3 size={18} color="#818cf8" />
            <span>Side-by-Side Performance Metrics</span>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>Page Faults</th>
                <th>Page Hits</th>
                <th>Hit Ratio</th>
                <th>Fault Rate</th>
                <th>TLB Hit Ratio</th>
                <th>Memory EAT (ns)</th>
                <th>Demand Paging EAT (µs)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {comparison.summaries.map((s) => (
                <tr key={s.algorithm}>
                  <td>
                    <strong>{s.algorithm}</strong>
                    {s.pageFaults === minFaults && (
                      <span className="badge green" style={{ marginLeft: 8 }}>BEST</span>
                    )}
                  </td>
                  <td style={{ color: '#fda4af' }}>{s.pageFaults}</td>
                  <td style={{ color: '#6ee7b7' }}>{s.pageHits}</td>
                  <td>{s.hitRatio}%</td>
                  <td>{s.faultRate}%</td>
                  <td>{s.tlbHitRatio}%</td>
                  <td>{s.eatMemoryNs} ns</td>
                  <td>{s.eatTotalUs} µs</td>
                  <td>
                    <span className={`badge ${s.thrashingRisk ? 'red' : 'green'}`}>
                      {s.thrashingRisk ? 'THRASHING RISK' : 'STABLE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
