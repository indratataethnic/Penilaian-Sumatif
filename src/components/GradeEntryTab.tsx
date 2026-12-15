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
  calculateSubjectFinalScore,
  getExamColumnIds,
  getSubjectSasScore,
} from '../utils/calculations';
import {
  Plus,
  Trash2,
  X,
  UserPlus,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Award,
  Users,
} from 'lucide-react';

interface GradeEntryTabProps {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  currentSemester: Semester;
  settings: AppSettings;
  onUpdateScore: (studentId: string, subjectId: string, columnId: string, value: number | null) => void;
  onAddColumn: () => void;
  onDeleteColumn: (columnId: string, columnLabel: string) => void;
  onOpenAddStudent: () => void;
  onDeleteStudent: (studentId: string, studentName: string) => void;
  onOpenAddSubject: () => void;
}

export const GradeEntryTab: React.FC<GradeEntryTabProps> = ({
  students,
  subjects,
  columns,
  grades,
  currentSemester,
  settings,
  onUpdateScore,
  onAddColumn,
  onDeleteColumn,
  onOpenAddStudent,
  onDeleteStudent,
  onOpenAddSubject,
}) => {
  const [activeSubjectId, setActiveSubjectId] = useState<string>(subjects[0]?.id || 'pabp');

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) || subjects[0];
  const { sasId } = getExamColumnIds(columns);

  const stats = activeSubject
    ? calculateSubjectClassStats(
        activeSubject.id,
        students,
        columns,
        grades,
        currentSemester,
        settings.kkm
      )
    : { average: 0, highest: 0, lowest: 0, totalStudents: 0, tuntas: 0, remedial: 0, completionRate: 0 };

  const handleScoreChange = (studentId: string, columnId: string, rawVal: string) => {
    if (rawVal === '') {
      onUpdateScore(studentId, activeSubject.id, columnId, null);
      return;
    }
    const num = parseFloat(rawVal);
    if (!isNaN(num)) {
      const clamped = Math.max(0, Math.min(100, Math.round(num * 10) / 10));
      onUpdateScore(studentId, activeSubject.id, columnId, clamped);
    }
  };

  return (
    <div className="space-y-6">
      {/* Subject Selector Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Pilih Mata Pelajaran:
            </span>
          </div>
          <button
            onClick={onOpenAddSubject}
            className="text-xs font-semibold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Mapel Lain</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {subjects.map((subj) => {
            const isActive = subj.id === activeSubjectId;
            return (
              <button
                key={subj.id}
                onClick={() => setActiveSubjectId(subj.id)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <span>{subj.nama}</span>
                {subj.isCustom && (
                  <span
                    className={`text-[9px] px-1 rounded ${
                      isActive ? 'bg-blue-700 text-white' : 'bg-purple-100 text-purple-700'
                    }`}
                  >
                    Custom
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Performance & KKM Overview Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Rata-rata Mapel</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums font-mono">
              {stats.average}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Tuntas SAS (≥ {settings.kkm})</p>
            <p className="text-xl font-bold text-emerald-600 tabular-nums font-mono">
              {stats.tuntas} <span className="text-xs font-normal text-slate-400">({stats.completionRate}%)</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Remedial SAS (&lt; {settings.kkm})</p>
            <p className="text-xl font-bold text-rose-600 tabular-nums font-mono">
              {stats.remedial} <span className="text-xs font-normal text-slate-400">siswa</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Tertinggi / Terendah</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums font-mono">
              {stats.highest} <span className="text-slate-400 font-normal">/</span> {stats.lowest}
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Top Toolbar */}
        <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Entri Nilai: {activeSubject?.nama}
            </h3>
            <p className="text-xs text-slate-500">
              Semester {currentSemester === '1' ? '1 (Ganjil)' : '2 (Genap)'} · Status remedial sementara hanya berlaku pada nilai SAS (&lt; KKM {settings.kkm}).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onAddColumn}
              className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kolom Sumatif</span>
            </button>
            <button
              onClick={onOpenAddStudent}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Tambah Murid</span>
            </button>
          </div>
        </div>

        {/* Table View */}
        {students.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700">Daftar Murid Masih Kosong</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Silakan tambahkan murid secara manual atau gunakan tombol "Impor Excel/CSV" untuk mendaftarkan murid secara otomatis.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={onOpenAddStudent}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Tambah Murid Baru</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 w-12 text-center">No. Absen</th>
                  <th className="py-3 px-4 min-w-[200px]">Nama Lengkap Murid</th>

                  {/* Dynamic Summative Columns with Delete 'x' for ALL columns including STS & SAS */}
                  {columns.map((col) => {
                    return (
                      <th
                        key={col.id}
                        className={`py-3 px-3 text-center min-w-[110px] ${
                          col.isExam ? 'bg-amber-50/50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span className={col.isExam ? 'text-amber-800 font-bold' : ''}>
                            {col.label}
                          </span>
                          {/* Red cross '×' delete button always visible on ALL columns including STS & SAS */}
                          <button
                            type="button"
                            onClick={() => onDeleteColumn(col.id, col.label)}
                            title={`Hapus kolom ${col.label}`}
                            aria-label={`Hapus kolom ${col.label}`}
                            className="w-5 h-5 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-600 hover:text-rose-700 flex items-center justify-center text-xs font-bold leading-none transition-colors cursor-pointer shrink-0"
                          >
                            ×
                          </button>
                        </div>
                      </th>
                    );
                  })}

                  <th className="py-3 px-4 text-center font-bold bg-slate-100/80 min-w-[90px]">
                    Nilai Akhir
                  </th>
                  <th className="py-3 px-3 text-center min-w-[80px]">Status</th>
                  <th className="py-3 px-3 text-center w-12">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {students.map((student) => {
                  const finalScore = calculateSubjectFinalScore(
                    student.id,
                    currentSemester,
                    activeSubject.id,
                    columns,
                    grades
                  );
                  const sasScore = getSubjectSasScore(
                    student.id,
                    currentSemester,
                    activeSubject.id,
                    columns,
                    grades
                  );
                  const isSasRemedial = sasScore !== null && sasScore < settings.kkm;

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSasRemedial ? 'bg-rose-50/25' : ''
                      }`}
                    >
                      {/* No. Absen */}
                      <td className="py-3 px-4 text-center font-bold text-slate-800 tabular-nums font-mono">
                        {student.absen}
                      </td>

                      {/* Nama Murid */}
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {student.nama}
                      </td>

                      {/* Input Cells for each Column */}
                      {columns.map((col) => {
                        const rawScore =
                          grades[student.id]?.[currentSemester]?.[activeSubject.id]?.[col.id];
                        const val = typeof rawScore === 'number' ? rawScore : '';
                        const isCellBelowKKM =
                          col.id === sasId && typeof rawScore === 'number' && rawScore < settings.kkm;

                        return (
                          <td key={col.id} className="py-2 px-2 text-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={val}
                              onChange={(e) =>
                                handleScoreChange(student.id, col.id, e.target.value)
                              }
                              placeholder="-"
                              className={`w-16 py-1.5 px-2 text-center text-xs font-mono font-medium rounded-lg border transition-all tabular-nums ${
                                isCellBelowKKM
                                  ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold focus:ring-2 focus:ring-rose-400'
                                  : 'bg-white border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-500'
                              } focus:outline-none`}
                            />
                          </td>
                        );
                      })}

                      {/* Nilai Akhir */}
                      <td className="py-3 px-4 text-center font-extrabold text-sm tabular-nums font-mono bg-blue-50/70 text-blue-800">
                        {finalScore !== null ? finalScore : '-'}
                      </td>

                      {/* Status (berdasarkan nilai SAS saja) */}
                      <td className="py-3 px-3 text-center">
                        {sasScore !== null ? (
                          sasScore >= settings.kkm ? (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              Tuntas
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                              Remedial
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] text-slate-400">-</span>
                        )}
                      </td>

                      {/* Actions: Delete Student */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(student.id, student.nama)}
                          title={`Hapus data murid ${student.nama}`}
                          aria-label={`Hapus data murid ${student.nama}`}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
