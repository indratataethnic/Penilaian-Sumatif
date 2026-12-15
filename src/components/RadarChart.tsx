import React, { useState } from 'react';
import { Subject } from '../types';

interface RadarDataPoint {
  subject: Subject;
  studentScore: number;
  classAverage: number;
}

interface RadarChartProps {
  data: RadarDataPoint[];
  studentName: string;
  kkm: number;
}

export const RadarChart: React.FC<RadarChartProps> = ({ data, studentName, kkm }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length < 3) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-slate-500">
        Data mata pelajaran belum mencukupi untuk membuat grafik radar (minimal 3 mapel).
      </div>
    );
  }

  const size = 360;
  const center = size / 2;
  const radius = (size / 2) - 48; // padding for labels
  const angleStep = (Math.PI * 2) / data.length;

  // Grid levels at 40, 60, 75 (KKM), 100
  const levels = [40, 60, 80, 100];

  const getCoordinates = (value: number, index: number) => {
    // clamp value between 0 and 100
    const clamped = Math.max(0, Math.min(100, value));
    const r = (clamped / 100) * radius;
    const angle = index * angleStep - Math.PI / 2;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  // Generate student polygon path
  const studentPoints = data.map((d, i) => getCoordinates(d.studentScore, i));
  const studentPath =
    studentPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  // Generate class average polygon path
  const avgPoints = data.map((d, i) => getCoordinates(d.classAverage, i));
  const avgPath =
    avgPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  // KKM polygon path
  const kkmPoints = data.map((_, i) => getCoordinates(kkm, i));
  const kkmPath =
    kkmPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[380px] aspect-square">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible select-none"
        >
          {/* Background web circles / polygons */}
          {levels.map((lvl) => {
            const pts = data.map((_, i) => getCoordinates(lvl, i));
            const path =
              pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
              ' Z';
            return (
              <g key={`level-${lvl}`}>
                <path
                  d={path}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray={lvl === 100 ? 'none' : '3 3'}
                />
                <text
                  x={center + 3}
                  y={center - (lvl / 100) * radius + 11}
                  fontSize="9"
                  fill="#94A3B8"
                  className="tabular-nums font-mono"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {/* Radial Axis Lines & Labels */}
          {data.map((item, i) => {
            const endCoord = getCoordinates(100, i);
            const labelCoord = getCoordinates(114, i);
            const angleDeg = (i * 360) / data.length;
            let textAnchor: 'middle' | 'start' | 'end' = 'middle';
            if (labelCoord.x > center + 10) textAnchor = 'start';
            else if (labelCoord.x < center - 10) textAnchor = 'end';

            const isHovered = hoveredIndex === i;

            return (
              <g key={`axis-${item.subject.id}`}>
                <line
                  x1={center}
                  y1={center}
                  x2={endCoord.x}
                  y2={endCoord.y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={labelCoord.x}
                  y={labelCoord.y + 3}
                  textAnchor={textAnchor}
                  fontSize={isHovered ? '11' : '10'}
                  fontWeight={isHovered ? '700' : '500'}
                  fill={isHovered ? '#1E293B' : '#64748B'}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {item.subject.singkatan || item.subject.nama.slice(0, 7)}
                </text>
              </g>
            );
          })}

          {/* KKM reference line */}
          <path
            d={kkmPath}
            fill="none"
            stroke="#FCA5A5"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.8"
          />

          {/* Class Average Area */}
          <path
            d={avgPath}
            fill="rgba(245, 158, 11, 0.15)"
            stroke="#F59E0B"
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />

          {/* Student Score Area */}
          <path
            d={studentPath}
            fill="rgba(59, 130, 246, 0.25)"
            stroke="#2563EB"
            strokeWidth="2.5"
            className="transition-all duration-300"
          />

          {/* Data points for student */}
          {studentPoints.map((p, i) => {
            const isHovered = hoveredIndex === i;
            const item = data[i];
            const isBelowKKM = item.studentScore < kkm;

            return (
              <g
                key={`point-${item.subject.id}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 4}
                  fill={isBelowKKM ? '#EF4444' : '#2563EB'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredIndex !== null && data[hoveredIndex] && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs py-1.5 px-3 rounded-lg shadow-lg pointer-events-none z-10 whitespace-nowrap">
            <p className="font-semibold">{data[hoveredIndex].subject.nama}</p>
            <div className="flex items-center gap-3 mt-1 text-[11px]">
              <span className="text-blue-300">
                {studentName}: <strong className="tabular-nums">{data[hoveredIndex].studentScore}</strong>
              </span>
              <span className="text-amber-300">
                Rata-rata: <strong className="tabular-nums">{data[hoveredIndex].classAverage}</strong>
              </span>
              <span className="text-rose-300">
                KKM: <strong className="tabular-nums">{kkm}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-1.5 bg-blue-600 rounded-sm"></span>
          <span>Nilai Murid</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-1.5 bg-amber-500 rounded-sm"></span>
          <span>Rata-rata Kelas</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-0.5 border-t border-dashed border-rose-400"></span>
          <span>Batas KKM ({kkm})</span>
        </div>
      </div>
    </div>
  );
};
