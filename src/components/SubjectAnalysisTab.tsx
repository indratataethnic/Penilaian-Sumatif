import React from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
  AppSettings,
} from '../types';
import { calculateSubjectClassStats } from '../utils/calculations';
import {
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Award,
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
    return {
      subject: subj,
      ...stats,
    };
  });

  return (
    <div className="space-y-6">
      {/* Bar Chart Overview: Average per Subject vs KKM */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">
                Grafik Perbandingan Rata-rata Kelas per Mata Pelajaran
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualisasi performa mata pelajaran dan perbandingannya dengan batas KKM ({settings.kkm})
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-blue-600"></span>
              <span>Rata-rata Mapel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-rose-500"></span>
              <span>KKM ({settings.kkm})</span>
            </div>
          </div>
        </div>

        {/* Responsive Bar Chart (SVG / HTML Bar) */}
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
      </div>

      {/* Grid of Subject Cards */}
      <div>
        <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
          Ringkasan Pencapaian & Jumlah Siswa Remedial per Mapel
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
                    <span className="text-slate-500">Tingkat Ketuntasan Kelas</span>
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
                    <p className="text-[10px] text-slate-500">Remedial</p>
                    <p className="text-xs font-bold tabular-nums font-mono">
                      {item.remedial} Siswa
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
