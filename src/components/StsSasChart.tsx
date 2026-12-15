import React from 'react';
import { Subject } from '../types';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export interface StsSasChartItem {
  subject: Subject;
  sts: number | null;
  sas: number | null;
  delta: number | null;
}

interface StsSasChartProps {
  data: StsSasChartItem[];
  kkm: number;
  emptyMessage?: string;
}

export const StsSasChart: React.FC<StsSasChartProps> = ({
  data,
  kkm,
  emptyMessage = 'Kolom STS atau SAS belum tersedia / belum memiliki nilai untuk dibandingkan.',
}) => {
  const hasAnyScore = data.some((d) => d.sts !== null || d.sas !== null);

  if (!hasAnyScore) {
    return (
      <div className="flex items-center justify-center h-52 text-xs text-slate-500 text-center px-4 bg-slate-50 rounded-xl border border-slate-100">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[460px] h-64 flex items-end gap-2 sm:gap-3 pt-10 pb-2 px-2 border-b border-slate-200 relative">
          {/* KKM Horizontal Reference Line */}
          <div
            className="absolute left-0 right-0 border-b-2 border-dashed border-rose-400 z-10 pointer-events-none flex items-center justify-end pr-2"
            style={{ bottom: `${(kkm / 100) * 82}%` }}
          >
            <span className="text-[10px] font-bold text-rose-600 bg-white/95 px-1.5 py-0.5 rounded-sm shadow-xs font-mono tabular-nums">
              KKM: {kkm}
            </span>
          </div>

          {data.map((item) => {
            const stsHeight =
              item.sts !== null ? Math.max(4, Math.min(100, (item.sts / 100) * 82)) : 0;
            const sasHeight =
              item.sas !== null ? Math.max(4, Math.min(100, (item.sas / 100) * 82)) : 0;
            const isUp = item.delta !== null && item.delta > 0;
            const isDown = item.delta !== null && item.delta < 0;

            return (
              <div
                key={item.subject.id}
                className="flex-1 min-w-[44px] flex flex-col items-center h-full justify-end group relative"
              >
                {/* Hover Tooltip */}
                <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] py-1.5 px-2.5 rounded-lg whitespace-nowrap z-20 pointer-events-none shadow-lg">
                  <p className="font-semibold mb-0.5">{item.subject.nama}</p>
                  <div className="flex items-center gap-2.5 font-mono tabular-nums text-[10px]">
                    <span className="text-sky-300">STS: {item.sts ?? '-'}</span>
                    <span className="text-blue-200">SAS: {item.sas ?? '-'}</span>
                    {item.delta !== null && (
                      <span
                        className={
                          isUp
                            ? 'text-emerald-300 font-bold'
                            : isDown
                            ? 'text-rose-300 font-bold'
                            : 'text-slate-300'
                        }
                      >
                        {item.delta > 0 ? `+${item.delta}` : item.delta}
                      </span>
                    )}
                  </div>
                </div>

                {/* Delta label above bar pair */}
                <div className="mb-1.5 h-4 flex items-center justify-center">
                  {item.delta !== null ? (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[10px] font-bold font-mono tabular-nums ${
                        isUp
                          ? 'text-emerald-600'
                          : isDown
                          ? 'text-rose-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : isDown ? (
                        <TrendingDown className="w-3 h-3" />
                      ) : (
                        <Minus className="w-3 h-3" />
                      )}
                      {item.delta > 0 ? `+${item.delta}` : item.delta}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-300 font-mono">-</span>
                  )}
                </div>

                {/* Paired Bars */}
                <div className="flex items-end justify-center gap-1 w-full h-full">
                  {/* STS Bar */}
                  <div
                    className="w-3.5 sm:w-4.5 rounded-t-md bg-sky-400 group-hover:bg-sky-500 transition-colors"
                    style={{ height: `${stsHeight}%` }}
                    title={`STS: ${item.sts ?? '-'}`}
                  />
                  {/* SAS Bar */}
                  <div
                    className={`w-3.5 sm:w-4.5 rounded-t-md transition-colors ${
                      item.sas !== null && item.sas < kkm
                        ? 'bg-rose-500 group-hover:bg-rose-600'
                        : 'bg-blue-700 group-hover:bg-blue-800'
                    }`}
                    style={{ height: `${sasHeight}%` }}
                    title={`SAS: ${item.sas ?? '-'}`}
                  />
                </div>

                {/* Subject abbreviation */}
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 mt-2 truncate max-w-full text-center">
                  {item.subject.singkatan}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-sky-400" />
          <span>STS (Tengah Semester)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-blue-700" />
          <span>SAS (Akhir Semester)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-rose-500" />
          <span>SAS di bawah KKM</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-rose-400" />
          <span>Batas KKM ({kkm})</span>
        </div>
      </div>
    </div>
  );
};
