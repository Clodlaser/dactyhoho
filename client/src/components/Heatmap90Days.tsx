import React from 'react';
import { formatDurationVerbose } from '@shared';

interface HeatmapDay {
  date: string;
  active_ms: number;
  goal_met: boolean;
  is_vacation: boolean;
  is_required: boolean;
}

interface Heatmap90DaysProps {
  days: HeatmapDay[];
  dailyGoalMinutes: number;
}

export const Heatmap90Days: React.FC<Heatmap90DaysProps> = ({ days, dailyGoalMinutes }) => {
  const goalMs = Math.max(1, dailyGoalMinutes * 60_000);

  // Organize into columns of 7 rows (Mon=0 .. Sun=6)
  const columns: Array<Array<HeatmapDay | null>> = [];
  if (days.length > 0) {
    const firstDate = days[0].date;
    const [y, m, d] = firstDate.split('-').map(Number);
    const jsDay = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
    const startRow = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun

    let currentCol: Array<HeatmapDay | null> = Array(7).fill(null);
    let row = startRow;

    for (const day of days) {
      currentCol[row] = day;
      row += 1;
      if (row === 7) {
        columns.push(currentCol);
        currentCol = Array(7).fill(null);
        row = 0;
      }
    }
    if (currentCol.some((c) => c !== null)) {
      columns.push(currentCol);
    }
  }

  const getFill = (day: HeatmapDay): string => {
    if (day.goal_met) return '#059669'; // Emerald-600
    if (day.active_ms > 0) {
      const ratio = day.active_ms / goalMs;
      if (ratio >= 0.5) return '#38bdf8'; // Sky-400
      return '#bae6fd'; // Sky-200
    }
    if (day.is_vacation) return '#fef3c7'; // Amber-100
    if (!day.is_required) return '#f1f5f9'; // Slate-100
    return '#e2e8f0'; // Slate-200
  };

  const cellSize = 15;
  const gap = 4;
  const labelWidth = 26;
  const svgWidth = labelWidth + columns.length * (cellSize + gap) + 4;
  const svgHeight = 7 * (cellSize + gap) + 8;
  const dayLabels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-base font-bold text-slate-900">Activité sur 90 jours</h3>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" /> Objectif validé
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-sky-400 inline-block" /> Séance partielle
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-300 inline-block" /> Vacances
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-slate-200 inline-block" /> Aucune séance
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block"
          role="img"
          aria-label="Heatmap d'activité sur 90 jours"
        >
          {dayLabels.map((lbl, r) => (
            <text
              key={r}
              x={6}
              y={r * (cellSize + gap) + 12}
              fontSize="10"
              fontWeight="600"
              fill="#64748b"
            >
              {lbl}
            </text>
          ))}

          {columns.map((col, cIdx) =>
            col.map((day, rIdx) => {
              if (!day) return null;
              const x = labelWidth + cIdx * (cellSize + gap);
              const y = rIdx * (cellSize + gap);
              const titleText = `${day.date} — ${
                day.goal_met
                  ? 'Validé'
                  : day.is_vacation
                  ? 'Mode Vacances'
                  : day.active_ms > 0
                  ? 'En cours'
                  : day.is_required
                  ? 'Non effectué'
                  : 'Jour optionnel'
              } (${formatDurationVerbose(day.active_ms)})`;

              return (
                <rect
                  key={day.date}
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={3}
                  fill={getFill(day)}
                  stroke={day.is_vacation && !day.goal_met ? '#f59e0b' : 'transparent'}
                  strokeWidth={1}
                >
                  <title>{titleText}</title>
                </rect>
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
};
