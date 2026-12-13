import React from 'react';

interface ChartPoint {
  date: string;
  avg_wpm: number;
  avg_accuracy: number;
  active_minutes: number;
}

interface ProgressChartsProps {
  data: ChartPoint[];
}

export const ProgressCharts: React.FC<ProgressChartsProps> = ({ data }) => {
  const width = 640;
  const height = 210;
  const padLeft = 40;
  const padRight = 40;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const activePoints = data.filter((d) => d.active_minutes > 0 || d.avg_wpm > 0);
  const maxWpm = Math.max(25, ...data.map((d) => Math.ceil(d.avg_wpm / 5) * 5 + 5));

  const xAt = (idx: number) =>
    data.length <= 1 ? padLeft : padLeft + (idx / (data.length - 1)) * plotW;

  const yWpm = (wpm: number) => padTop + plotH - (Math.min(maxWpm, wpm) / maxWpm) * plotH;
  const yAcc = (acc: number) => padTop + plotH - (Math.min(100, Math.max(0, acc)) / 100) * plotH;

  const wpmPoints = data
    .map((d, i) => (d.active_minutes > 0 || d.avg_wpm > 0 ? { x: xAt(i), y: yWpm(d.avg_wpm), d } : null))
    .filter((p): p is { x: number; y: number; d: ChartPoint } => p !== null);

  const accPoints = data
    .map((d, i) =>
      d.active_minutes > 0 || d.avg_wpm > 0 ? { x: xAt(i), y: yAcc(d.avg_accuracy), d } : null
    )
    .filter((p): p is { x: number; y: number; d: ChartPoint } => p !== null);

  const toPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-base font-bold text-slate-900">Progression sur 30 jours</h3>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-sky-700">
            <span className="w-3 h-1 rounded-full bg-sky-600 inline-block" /> MPM nets (gauche)
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-3 h-1 rounded-full bg-emerald-600 inline-block" /> Précision % (droite)
          </span>
        </div>
      </div>

      {activePoints.length === 0 ? (
        <div className="h-[190px] flex items-center justify-center text-sm text-slate-400">
          Aucune séance enregistrée sur les 30 derniers jours.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-h-[220px]"
            role="img"
            aria-label="Courbes MPM et précision sur 30 jours"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padTop + plotH * (1 - frac);
              return (
                <g key={frac}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text x={padLeft - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#0369a1">
                    {Math.round(maxWpm * frac)}
                  </text>
                  <text
                    x={width - padRight + 6}
                    y={y + 4}
                    textAnchor="start"
                    fontSize="10"
                    fill="#047857"
                  >
                    {Math.round(100 * frac)}%
                  </text>
                </g>
              );
            })}

            {/* X-axis dates (every 7 days) */}
            {data.map((d, i) => {
              if (i % 7 !== 0 && i !== data.length - 1) return null;
              return (
                <text
                  key={d.date}
                  x={xAt(i)}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                >
                  {d.date.slice(5)}
                </text>
              );
            })}

            {/* Accuracy curve */}
            {accPoints.length > 1 && (
              <path
                d={toPath(accPoints)}
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {accPoints.map((p) => (
              <circle key={`acc-${p.d.date}`} cx={p.x} cy={p.y} r="3.5" fill="#059669">
                <title>{`${p.d.date} : ${p.d.avg_accuracy} %`}</title>
              </circle>
            ))}

            {/* WPM curve */}
            {wpmPoints.length > 1 && (
              <path
                d={toPath(wpmPoints)}
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {wpmPoints.map((p) => (
              <circle key={`wpm-${p.d.date}`} cx={p.x} cy={p.y} r="3.5" fill="#0284c7">
                <title>{`${p.d.date} : ${p.d.avg_wpm} MPM`}</title>
              </circle>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
};
