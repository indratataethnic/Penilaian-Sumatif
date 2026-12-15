import React, { useState, useMemo } from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
  AppSettings,
} from '../types';
import { calculateClassSummaries } from '../utils/calculations';
import { exportClassRecapToExcel, downloadExcelTemplate } from '../utils/excel';
import {
  Download,
  FileSpreadsheet,
  Search,
  ArrowUpDown,
  AlertTriangle,
  CheckCircle2,
  Filter,
  FileDown,
} from 'lucide-react';

interface ClassRecapTabProps {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  currentSemester: Semester;
  settings: AppSettings;
  onOpenImport: () => void;
}

export const ClassRecapTab: React.FC<ClassRecapTabProps> = ({
  students,
  subjects,
  columns,
  grades,
  currentSemester,
  settings,
  onOpenImport,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'tuntas' | 'remedial'>('all');
  const [sortBy, setSortBy] = useState<'absen' | 'rank' | 'average' | 'remedial'>('absen');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Compute all summaries
  const summaries = useMemo(() => {
    return calculateClassSummaries(
      students,
      subjects,
      columns,
      grades,
      currentSemester,
      settings.kkm
    );
  }, [students, subjects, columns, grades, currentSemester, settings.kkm]);

  // Filter & Sort
  const filteredSummaries = useMemo(() => {
    let result = [...summaries];

    // Search filter
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (s) =>
          s.student.nama.toLowerCase().includes(q) ||
          s.student.absen.toString() === q
      );
    }

    // Remedial filter
    if (filterMode === 'tuntas') {
      result = result.filter((s) => s.remedialCount === 0);
    } else if (filterMode === 'remedial') {
      result = result.filter((s) => s.remedialCount > 0);
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'absen') comparison = a.student.absen - b.student.absen;
      else if (sortBy === 'rank') comparison = a.rank - b.rank;
      else if (sortBy === 'average') comparison = a.generalAverage - b.generalAverage;
      else if (sortBy === 'remedial') comparison = a.remedialCount - b.remedialCount;

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [summaries, search, filterMode, sortBy, sortOrder]);

  const handleSortToggle = (type: 'absen' | 'rank' | 'average' | 'remedial') => {
    if (sortBy === type) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(type);
      setSortOrder(type === 'average' ? 'desc' : 'asc');
    }
  };

  const handleExportExcel = () => {
    exportClassRecapToExcel(
      students,
      subjects,
      columns,
      grades,
      currentSemester,
      settings.kkm,
      settings.className
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base">
            Rekapitulasi Nilai Kelas (Kurikulum Merdeka)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar nilai akhir seluruh mapel, rata-rata, jumlah remedial, dan peringkat siswa (Tanpa NISN).
          </p>
        </div>

        {/* Buttons: Impor Excel, Unduh Format, Ekspor Rekap */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => downloadExcelTemplate(students, subjects)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Unduh Format Excel</span>
          </button>
          <button
            onClick={onOpenImport}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Impor Excel/CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Ekspor Rekap Excel</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan nama atau no. absen..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 font-semibold rounded-lg transition-all ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({summaries.length})
            </button>
            <button
              onClick={() => setFilterMode('tuntas')}
              className={`px-3 py-1 font-semibold rounded-lg transition-all ${
                filterMode === 'tuntas' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tuntas Penuh ({summaries.filter((s) => s.remedialCount === 0).length})
            </button>
            <button
              onClick={() => setFilterMode('remedial')}
              className={`px-3 py-1 font-semibold rounded-lg transition-all ${
                filterMode === 'remedial' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ada Remedial ({summaries.filter((s) => s.remedialCount > 0).length})
            </button>
          </div>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th
                  onClick={() => handleSortToggle('absen')}
                  className="py-3 px-3 w-16 text-center cursor-pointer hover:bg-slate-100 select-none"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Absen</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-3 px-4 min-w-[190px]">Nama Murid</th>

                {/* Mapel Columns */}
                {subjects.map((subj) => (
                  <th
                    key={subj.id}
                    className="py-3 px-2 text-center min-w-[70px] whitespace-nowrap"
                    title={subj.nama}
                  >
                    {subj.singkatan}
                  </th>
                ))}

                {/* Rata-rata */}
                <th
                  onClick={() => handleSortToggle('average')}
                  className="py-3 px-3 text-center bg-blue-50/70 font-bold text-blue-900 min-w-[80px] cursor-pointer hover:bg-blue-100/70 select-none"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Rata-rata</span>
                    <ArrowUpDown className="w-3 h-3 text-blue-400" />
                  </div>
                </th>

                {/* Jumlah Remedial */}
                <th
                  onClick={() => handleSortToggle('remedial')}
                  className="py-3 px-3 text-center bg-rose-50/50 font-bold text-rose-900 min-w-[95px] cursor-pointer hover:bg-rose-100/50 select-none"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Jml Remedial</span>
                    <ArrowUpDown className="w-3 h-3 text-rose-400" />
                  </div>
                </th>

                {/* Peringkat */}
                <th
                  onClick={() => handleSortToggle('rank')}
                  className="py-3 px-3 text-center font-bold text-slate-800 min-w-[70px] cursor-pointer hover:bg-slate-100 select-none"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Peringkat</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSummaries.length === 0 ? (
                <tr>
                  <td colSpan={subjects.length + 5} className="py-8 text-center text-slate-400">
                    Tidak ada siswa yang sesuai dengan filter atau kata kunci.
                  </td>
                </tr>
              ) : (
                filteredSummaries.map((item) => {
                  return (
                    <tr
                      key={item.student.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        item.remedialCount > 0 ? 'bg-rose-50/15' : ''
                      }`}
                    >
                      {/* No. Absen */}
                      <td className="py-2.5 px-3 text-center font-bold text-slate-800 tabular-nums font-mono">
                        {item.student.absen}
                      </td>

                      {/* Nama Murid */}
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {item.student.nama}
                      </td>

                      {/* Subject Scores */}
                      {subjects.map((subj) => {
                        const score = item.subjectAverages[subj.id];
                        const isBelow = score !== undefined && score > 0 && score < settings.kkm;

                        return (
                          <td
                            key={subj.id}
                            className={`py-2.5 px-2 text-center tabular-nums font-mono ${
                              isBelow
                                ? 'text-rose-700 font-bold bg-rose-50/70'
                                : 'text-slate-700'
                            }`}
                          >
                            {score && score > 0 ? score : '-'}
                          </td>
                        );
                      })}

                      {/* General Average */}
                      <td className="py-2.5 px-3 text-center font-extrabold text-blue-700 bg-blue-50/40 tabular-nums font-mono">
                        {item.generalAverage}
                      </td>

                      {/* Remedial Count */}
                      <td className="py-2.5 px-3 text-center font-bold tabular-nums font-mono">
                        {item.remedialCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            {item.remedialCount} Mapel
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold text-[11px]">
                            0 (Tuntas)
                          </span>
                        )}
                      </td>

                      {/* Rank */}
                      <td className="py-2.5 px-3 text-center font-extrabold text-slate-800 tabular-nums font-mono">
                        #{item.rank}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
