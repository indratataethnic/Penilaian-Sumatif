import React, { useState } from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
  AppSettings,
} from '../types';
import {
  calculateSubjectClassStats,
  calculateSubjectStsSasClassStats,
  getExamColumnIds,
} from '../utils/calculations';
import { StsSasChart } from './StsSasChart';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  BookOpen,
} from 'lucide-react';

interface SubjectAnalysisTabProps {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  currentSemester: Semester;
  settings: AppSettings;
}

export const SubjectAnalysisTab: React.FC<SubjectAnalysisTabProps> = ({
  students,
  subjects,
  columns,
  grades,
  currentSemester,
  settings,
}) => {
  const { stsId, sasId } = getExamColumnIds(columns);
  const hasStsSas = Boolean(stsId && sasId);
  const [chartView, setChartView] = useState<'sts_sas' | 'final'>('sts_sas');

  // Precalculate stats for all subjects
  const subjectStatsList = subjects.map((subj) => {
    const stats = calculateSubjectClassStats(
      subj.id,
      students,
      columns,
      grades,
      currentSemester,
      settings.kkm
    );
    const stsSas = calculateSubjectStsSasClassStats(
      subj.id,
      students,
      columns,
      grades,
      currentSemester,
      settings.kkm
    );
    return {
      subject: subj,
      ...stats,
      stsSas,
    };
  });

  // Class-wide average STS vs SAS across subjects with valid data
  const stsAverages = subjectStatsList
    .map((s) => s.stsSas.avgSts)
    .filter((v): v is number => v !== null);
  const sasAverages = subjectStatsList
    .map((s) => s.stsSas.avgSas)
    .filter((v): v is number => v !== null);
  const deltaAverages = subjectStatsList
    .map((s) => s.stsSas.avgDelta)
    .filter((v): v is number => v !== null);

  const classAvgSts =
    stsAverages.length > 0
      ? Math.round((stsAverages.reduce((a, b) => a + b, 0) / stsAverages.length) * 10) / 10
      : null;
  const classAvgSas =
    sasAverages.length > 0
      ? Math.round((sasAverages.reduce((a, b) => a + b, 0) / sasAverages.length) * 10) / 10
      : null;
  const classAvgDelta =
    deltaAverages.length > 0
      ? Math.round((deltaAverages.reduce((a, b) => a + b, 0) / deltaAverages.length) * 10) / 10
      : null;

  const mapelUpCount = subjectStatsList.filter(
    (s) => s.stsSas.avgDelta !== null && s.stsSas.avgDelta > 0
  ).length;
  const mapelDownCount = subjectStatsList.filter(
    (s) => s.stsSas.avgDelta !== null && s.stsSas.avgDelta < 0
  ).length;
  const mapelSameCount = subjectStatsList.filter(
    (s) => s.stsSas.avgDelta !== null && s.stsSas.avgDelta === 0
  ).length;

  const activeChartView = hasStsSas ? chartView : 'final';

  return (
    <div className="space-y-6">
      {/* Class-wide STS vs SAS Summary Strip */}
      {hasStsSas && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
            <p className="text-[11px] font-medium text-slate-500">Rata-rata Kelas STS</p>
            <p className="text-xl font-bold text-sky-700 font-mono tabular-nums mt-0.5">
              {classAvgSts !== null ? classAvgSts : '-'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
            <p className="text-[11px] font-medium text-slate-500">Rata-rata Kelas SAS</p>
            <p className="text-xl font-bold text-blue-800 font-mono tabular-nums mt-0.5">
              {classAvgSas !== null ? classAvgSas : '-'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
            <p className="text-[11px] font-medium text-slate-500">Selisih Rata-rata (SAS − STS)</p>
            {classAvgDelta !== null ? (
              <p
                className={`text-xl font-bold font-mono tabular-nums mt-0.5 inline-flex items-center gap-1 ${
                  classAvgDelta > 0
                    ? 'text-emerald-600'
                    : classAvgDelta < 0
                    ? 'text-rose-600'
                    : 'text-slate-600'
                }`}
              >
                {classAvgDelta > 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : classAvgDelta < 0 ? (
                  <TrendingDown className="w-4 h-4" />
                ) : (
                  <Minus className="w-4 h-4" />
                )}
                {classAvgDelta > 0 ? `+${classAvgDelta}` : classAvgDelta}
              </p>
            ) : (
              <p className="text-xl font-bold text-slate-400 font-mono mt-0.5">-</p>
            )}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
            <p className="text-[11px] font-medium text-slate-500">Tren Mata Pelajaran</p>
            {deltaAverages.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold mt-1.5 tabular-nums">
                <span className="text-emerald-700">{mapelUpCount} Naik</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-600">{mapelSameCount} Tetap</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-rose-700">{mapelDownCount} Turun</span>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-1.5">Belum ada pasangan STS & SAS</p>
            )}
          </div>
        </div>
      )}

      {/* Bar Chart Overview with View Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">
                {activeChartView === 'sts_sas'
                  ? 'Perbandingan Rata-rata Kelas: STS vs SAS'
                  : 'Grafik Perbandingan Rata-rata Kelas per Mata Pelajaran'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeChartView === 'sts_sas'
                ? `Melihat kenaikan atau penurunan capaian kelas dari STS ke SAS terhadap KKM (${settings.kkm})`
                : `Visualisasi performa rata-rata nilai akhir mapel dan perbandingannya dengan KKM (${settings.kkm})`}
            </p>
          </div>

          {hasStsSas && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit shrink-0">
              <button
                type="button"
                onClick={() => setChartView('sts_sas')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  activeChartView === 'sts_sas'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                STS vs SAS
              </button>
              <button
                type="button"
                onClick={() => setChartView('final')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  activeChartView === 'final'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Nilai Akhir
              </button>
            </div>
          )}
        </div>

        {activeChartView === 'sts_sas' ? (
          <StsSasChart
            data={subjectStatsList.map((item) => ({
              subject: item.subject,
              sts: item.stsSas.avgSts,
              sas: item.stsSas.avgSas,
              delta: item.stsSas.avgDelta,
            }))}
            kkm={settings.kkm}
          />
        ) : (
          <>
            <div className="h-64 flex items-end gap-2 sm:gap-4 pt-6 pb-2 px-2 border-b border-slate-200 relative">
              {/* KKM Horizontal Line */}
              <div
                className="absolute left-0 right-0 border-b-2 border-dashed border-rose-400 z-10 pointer-events-none flex items-center justify-end pr-2"
                style={{ bottom: `${(settings.kkm / 100) * 88}%` }}
              >
                <span className="text-[10px] font-bold text-rose-600 bg-white/90 px-1 rounded-sm shadow-xs font-mono">
                  KKM: {settings.kkm}
                </span>
              </div>

              {subjectStatsList.map((item) => {
                const heightPercent = Math.min(100, (item.average / 100) * 88);
                const isBelowKKM = item.average < settings.kkm;

                return (
                  <div
                    key={item.subject.id}
                    className="flex-1 flex flex-col items-center h-full justify-end group relative"
                  >
                    {/* Floating tooltip on hover */}
                    <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] py-1 px-2 rounded-md whitespace-nowrap z-20 pointer-events-none shadow-md">
                      <p className="font-semibold">{item.subject.nama}</p>
                      <p className="text-blue-300">Rata-rata: {item.average}</p>
                    </div>

                    {/* Score label above bar */}
                    <span className="text-[10px] sm:text-xs font-bold text-slate-700 mb-1 tabular-nums font-mono">
                      {item.average > 0 ? item.average : '-'}
                    </span>

                    {/* Vertical Bar */}
                    <div
                      className={`w-full max-w-[42px] rounded-t-lg transition-all duration-300 ${
                        isBelowKKM
                          ? 'bg-gradient-to-t from-rose-500 to-rose-400 group-hover:from-rose-600 group-hover:to-rose-500'
                          : 'bg-gradient-to-t from-blue-600 to-indigo-500 group-hover:from-blue-700 group-hover:to-indigo-600'
                      }`}
                      style={{ height: `${Math.max(4, heightPercent)}%` }}
                    ></div>

                    {/* Bottom Subject Abbreviation */}
                    <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 mt-2 truncate max-w-full text-center">
                      {item.subject.singkatan}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-4 mt-3 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-blue-600"></span>
                <span>Rata-rata Mapel</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-rose-500"></span>
                <span>KKM ({settings.kkm})</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Grid of Subject Cards */}
      <div>
        <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
          Ringkasan Pencapaian & Jumlah Siswa Remedial SAS per Mapel
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjectStatsList.map((item) => {
            const hasRemedial = item.remedial > 0;

            return (
              <div
                key={item.subject.id}
                className={`bg-white rounded-2xl border p-5 shadow-xs transition-all hover:shadow-md ${
                  hasRemedial ? 'border-rose-200/80' : 'border-slate-200'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        hasRemedial
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-900 text-sm leading-tight">
                        {item.subject.nama}
                      </h5>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Kode: {item.subject.singkatan}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-md tabular-nums font-mono ${
                      item.average >= settings.kkm
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    Rata: {item.average}
                  </span>
                </div>

                {/* Progress bar of ketuntasan */}
                <div className="my-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">Tingkat Ketuntasan SAS</span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {item.completionRate}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.completionRate >= 80
                          ? 'bg-emerald-500'
                          : item.completionRate >= 60
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${item.completionRate}%` }}
                    ></div>
                  </div>
                </div>

                {/* Details Strip */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                  <div className="p-2 rounded-lg bg-slate-50">
                    <p className="text-[10px] text-slate-500">Tertinggi</p>
                    <p className="text-xs font-bold text-slate-800 tabular-nums font-mono">
                      {item.highest}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <p className="text-[10px] text-slate-500">Terendah</p>
                    <p className="text-xs font-bold text-slate-800 tabular-nums font-mono">
                      {item.lowest}
                    </p>
                  </div>
                  <div
                    className={`p-2 rounded-lg ${
                      hasRemedial ? 'bg-rose-50 text-rose-700 font-bold' : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    <p className="text-[10px] text-slate-500">Remedial SAS</p>
                    <p className="text-xs font-bold tabular-nums font-mono">
                      {item.remedial} Siswa
                    </p>
                  </div>
                </div>

                {/* STS vs SAS Comparison Footer */}
                {item.stsSas.available && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] gap-2">
                    <div className="flex items-center gap-2 text-slate-600 font-mono tabular-nums">
                      <span>STS: <strong className="text-sky-700">{item.stsSas.avgSts ?? '-'}</strong></span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span>SAS: <strong className="text-blue-800">{item.stsSas.avgSas ?? '-'}</strong></span>
                    </div>
                    {item.stsSas.avgDelta !== null ? (
                      <span
                        className={`inline-flex items-center gap-0.5 font-bold font-mono tabular-nums whitespace-nowrap ${
                          item.stsSas.avgDelta > 0
                            ? 'text-emerald-600'
                            : item.stsSas.avgDelta < 0
                            ? 'text-rose-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.stsSas.avgDelta > 0 ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : item.stsSas.avgDelta < 0 ? (
                          <TrendingDown className="w-3 h-3" />
                        ) : (
                          <Minus className="w-3 h-3" />
                        )}
                        {item.stsSas.avgDelta > 0
                          ? `+${item.stsSas.avgDelta}`
                          : item.stsSas.avgDelta}
                      </span>
                    ) : (
                      <span className="text-slate-400 font-mono">-</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
