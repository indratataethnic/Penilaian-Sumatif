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
  calculateSubjectFinalScore,
  calculateClassSummaries,
  calculateSubjectClassStats,
  calculateStudentStsSasSummary,
  getExamColumnIds,
  getSubjectSasScore,
} from '../utils/calculations';
import { RadarChart } from './RadarChart';
import { StsSasChart } from './StsSasChart';
import {
  Search,
  Sparkles,
  Award,
  AlertTriangle,
  CheckCircle2,
  Printer,
  ChevronRight,
  BookOpen,
  UserCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  RotateCcw,
  BarChart3,
} from 'lucide-react';

interface ParentPortalProps {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  semester: Semester;
  settings: AppSettings;
}

export const ParentPortal: React.FC<ParentPortalProps> = ({
  students,
  subjects,
  columns,
  grades,
  semester,
  settings,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      setSearchFeedback('Silakan ketikkan Nama Lengkap atau Nomor Absen murid terlebih dahulu.');
      return;
    }

    setSearchFeedback(null);

    // Try finding by exact absen first if number
    const absenNum = parseInt(query, 10);
    let found = !isNaN(absenNum)
      ? students.find((s) => s.absen === absenNum)
      : null;

    // Then find by student name
    if (!found) {
      found = students.find((s) => s.nama.toLowerCase().includes(query)) || null;
    }

    if (found) {
      setSelectedStudent(found);
    } else {
      setSearchFeedback(
        `Murid dengan kata kunci "${searchQuery}" tidak ditemukan. Pastikan ejaan nama atau nomor absen sudah benar.`
      );
    }
  };

  const handleResetSearch = () => {
    setSelectedStudent(null);
    setSearchQuery('');
    setSearchFeedback(null);
  };

  // If a student is selected, calculate all their metrics
  const summaries = calculateClassSummaries(
    students,
    subjects,
    columns,
    grades,
    semester,
    settings.kkm
  );
  const studentSummary = selectedStudent
    ? summaries.find((s) => s.student.id === selectedStudent.id)
    : null;

  // Radar data points
  const radarData = selectedStudent
    ? subjects.map((subj) => {
        const studentScore =
          calculateSubjectFinalScore(selectedStudent.id, semester, subj.id, columns, grades) || 0;
        const stats = calculateSubjectClassStats(
          subj.id,
          students,
          columns,
          grades,
          semester,
          settings.kkm
        );
        return {
          subject: subj,
          studentScore,
          classAverage: stats.average,
        };
      })
    : [];

  const stsSasSummary = selectedStudent
    ? calculateStudentStsSasSummary(
        selectedStudent.id,
        semester,
        subjects,
        columns,
        grades
      )
    : null;

  const { sasId } = getExamColumnIds(columns);
  const hasAnySasScore = selectedStudent
    ? subjects.some(
        (subj) =>
          getSubjectSasScore(selectedStudent.id, semester, subj.id, columns, grades) !== null
      )
    : false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search Bar & Title Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 mb-8 no-print">
        <div className="max-w-2xl mx-auto text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            Portal Informasi Hasil Belajar Siswa
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-2">
            Pencarian Rapor Nilai Sumatif Kelas 5A
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Silakan masukkan nama murid atau nomor absen untuk melihat transparansi penilaian sumatif,
            grafik kompetensi, dan capaian KKM semester ini.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (searchFeedback) setSearchFeedback(null);
                }}
                placeholder="Ketik Nama Murid atau No. Absen (contoh: Aditya atau 1)..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-sm font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>Cari Data</span>
            </button>
          </form>

          {/* Search feedback / warning if empty or not found */}
          {searchFeedback && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center gap-2 text-left animate-in fade-in">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{searchFeedback}</span>
            </div>
          )}
        </div>
      </div>

      {/* STATE 1: KOTAK PETUNJUK (Clean Initial Empty State) */}
      {!selectedStudent && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 sm:p-12 text-center max-w-3xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Panduan Akses Nilai Peserta Didik
          </h3>
          <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
            Untuk menjaga kerahasiaan data siswa, data capaian belajar tidak dimuat secara langsung.
            Gunakan kotak pencarian di atas dengan mengetikkan <strong>Nama Murid</strong> atau{' '}
            <strong>Nomor Absen</strong> anak Anda, kemudian tekan tombol <strong>Cari Data</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 text-left">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Pencarian Cepat</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Ketikkan nomor urut absen (1-{students.length || 15}) untuk langsung menemukan data siswa.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                <span>Grafik Radar Kompetensi</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Analisis perbandingan kekuatan visual capaian nilai anak terhadap rata-rata kelas.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Ketuntasan KKM ({settings.kkm})</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Transparansi status Tuntas atau Remedial berdasarkan nilai SAS pada setiap mata pelajaran.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STATE 2: ACTIVE SEARCH - STUDENT REPORT DASHBOARD */}
      {selectedStudent && studentSummary && (
        <div className="space-y-6">
          {/* Action Toolbar on Parent Portal: Reset Search & Print */}
          <div className="flex items-center justify-between no-print">
            <button
              onClick={handleResetSearch}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cari Siswa Lain</span>
            </button>
            <button
              onClick={() => window.print()}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3.5 py-1.5 rounded-lg shadow-xs flex items-center gap-2 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              <span>Cetak Ringkasan Nilai</span>
            </button>
          </div>

          {/* Student Profile Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-md">
                  {selectedStudent.absen}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                      Absen #{selectedStudent.absen}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {settings.className} · Semester {semester === '1' ? '1 (Ganjil)' : '2 (Genap)'}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">
                    {selectedStudent.nama}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {settings.schoolName} · Wali Kelas: {settings.teacherName} · Tahun Ajaran {settings.academicYear}
                  </p>
                </div>
              </div>

              {/* High Level Metrics */}
              <div className="flex items-center gap-4 sm:gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="text-center sm:text-right">
                  <p className="text-xs text-slate-500 font-medium">Rata-rata Nilai</p>
                  <p className="text-2xl font-extrabold text-blue-600 tabular-nums">
                    {studentSummary.generalAverage}
                  </p>
                </div>
                <div className="h-10 w-px bg-slate-200"></div>
                <div className="text-center sm:text-right">
                  <p className="text-xs text-slate-500 font-medium">Peringkat Kelas</p>
                  <p className="text-2xl font-extrabold text-slate-800 tabular-nums">
                    #{studentSummary.rank}{' '}
                    <span className="text-xs font-normal text-slate-400">/ {students.length}</span>
                  </p>
                </div>
                <div className="h-10 w-px bg-slate-200"></div>
                <div className="text-center sm:text-right">
                  <p className="text-xs text-slate-500 font-medium">Status SAS (KKM {settings.kkm})</p>
                  {hasAnySasScore ? (
                    <p
                      className={`text-sm font-bold px-2.5 py-1 rounded-md inline-block mt-1 ${
                        studentSummary.remedialCount === 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {studentSummary.remedialCount === 0
                        ? 'Semua Tuntas'
                        : `${studentSummary.remedialCount} Perlu Remedial`}
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-slate-400 mt-1">Belum ada nilai SAS</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Two-Column Grid: Strengths & Radar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Visual Radar Chart */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="font-bold text-slate-900 text-base">
                      Grafik Radar Kompetensi Mapel
                    </h4>
                    <p className="text-xs text-slate-500">
                      Perbandingan capaian nilai anak (biru) vs rata-rata kelas (oranye)
                    </p>
                  </div>
                </div>
                <RadarChart
                  data={radarData}
                  studentName={selectedStudent.nama.split(' ')[0]}
                  kkm={settings.kkm}
                />
              </div>
              <p className="text-[11px] text-slate-400 text-center mt-3 border-t border-slate-100 pt-3">
                Titik berwarna merah menunjukkan nilai di bawah KKM ({settings.kkm}). Arahkan kursor
                pada titik untuk melihat angka persis.
              </p>
            </div>

            {/* Strengths & Potential Highlights */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-base">
                      Analisis Keunggulan & Potensi Anak
                    </h4>
                    <p className="text-xs text-slate-500">
                      Catatan perkembangan capaian pembelajaran Kurikulum Merdeka
                    </p>
                  </div>
                </div>

                {/* Top Subjects Showcase */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-700">Mata Pelajaran Terunggul:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {studentSummary.topSubjects.map((item, idx) => (
                      <div
                        key={item.subject.id}
                        className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {item.subject.nama}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-blue-700 tabular-nums">
                          {item.score}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Narrative Insight */}
                  <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-2 leading-relaxed">
                    <p>
                      <strong>Catatan Apresiasi:</strong> Ananda{' '}
                      <span className="font-semibold text-slate-900">{selectedStudent.nama}</span>{' '}
                      menunjukkan bakat dan daya serap materi yang sangat baik pada bidang{' '}
                      <span className="text-blue-700 font-semibold">
                        {studentSummary.topSubjects.map((s) => s.subject.nama).join(', ')}
                      </span>
                      . Terus pertahankan semangat belajar dan eksplorasi minat tersebut.
                    </p>
                    {!hasAnySasScore ? (
                      <p className="text-slate-600 bg-slate-100/80 p-2.5 rounded-lg border border-slate-200">
                        <strong>Status Remedial SAS:</strong> Nilai SAS belum tersedia untuk menentukan status tuntas atau remedial.
                      </p>
                    ) : studentSummary.weakSubjects.length > 0 ? (
                      <p className="text-rose-700 bg-rose-50/80 p-2.5 rounded-lg border border-rose-200">
                        <strong>Perhatian Khusus (Remedial SAS):</strong> Terdapat{' '}
                        {studentSummary.weakSubjects.length} mata pelajaran dengan nilai SAS di bawah standar KKM (
                        {settings.kkm}):{' '}
                        {studentSummary.weakSubjects
                          .map((w) => `${w.subject.nama} (${w.score})`)
                          .join(', ')}
                        . Disarankan bimbingan intensif dan latihan penguatan bersama guru kelas.
                      </p>
                    ) : (
                      <p className="text-emerald-700 bg-emerald-50/80 p-2.5 rounded-lg border border-emerald-200">
                        <strong>Prestasi Istimewa:</strong> Seluruh nilai SAS mata pelajaran berhasil tuntas
                        mencapai atau melampaui KKM ({settings.kkm}). Pencapaian yang sangat
                        membanggakan!
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Wali Kelas: {settings.teacherName}</span>
                <span>KKM Acuan: {settings.kkm}</span>
              </div>
            </div>
          </div>

          {/* STS vs SAS Comparison Card */}
          {stsSasSummary && stsSasSummary.available && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-base">
                      Perbandingan Nilai STS vs SAS
                    </h4>
                    <p className="text-xs text-slate-500">
                      Perkembangan belajar anak dari tengah semester (STS) ke akhir semester (SAS)
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Rata-rata STS</p>
                  <p className="text-xl font-bold text-sky-700 font-mono tabular-nums mt-0.5">
                    {stsSasSummary.avgSts !== null ? stsSasSummary.avgSts : '-'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Rata-rata SAS</p>
                  <p className="text-xl font-bold text-blue-800 font-mono tabular-nums mt-0.5">
                    {stsSasSummary.avgSas !== null ? stsSasSummary.avgSas : '-'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Selisih (SAS − STS)</p>
                  {stsSasSummary.avgDelta !== null ? (
                    <p
                      className={`text-xl font-bold font-mono tabular-nums mt-0.5 inline-flex items-center gap-1 ${
                        stsSasSummary.avgDelta > 0
                          ? 'text-emerald-600'
                          : stsSasSummary.avgDelta < 0
                          ? 'text-rose-600'
                          : 'text-slate-600'
                      }`}
                    >
                      {stsSasSummary.avgDelta > 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : stsSasSummary.avgDelta < 0 ? (
                        <TrendingDown className="w-4 h-4" />
                      ) : (
                        <Minus className="w-4 h-4" />
                      )}
                      {stsSasSummary.avgDelta > 0
                        ? `+${stsSasSummary.avgDelta}`
                        : stsSasSummary.avgDelta}
                    </p>
                  ) : (
                    <p className="text-xl font-bold text-slate-400 font-mono mt-0.5">-</p>
                  )}
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Tren per Mapel</p>
                  {stsSasSummary.pairCount > 0 ? (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold mt-1.5 tabular-nums">
                      <span className="text-emerald-700">{stsSasSummary.upCount} Naik</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-600">{stsSasSummary.sameCount} Tetap</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-rose-700">{stsSasSummary.downCount} Turun</span>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1.5">Menunggu data lengkap</p>
                  )}
                </div>
              </div>

              <StsSasChart
                data={stsSasSummary.items.map((item) => ({
                  subject: item.subject,
                  sts: item.sts,
                  sas: item.sas,
                  delta: item.delta,
                }))}
                kkm={settings.kkm}
              />
            </div>
          )}

          {/* Detailed Grades Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-slate-900 text-base">
                  Rincian Nilai Sumatif per Mata Pelajaran
                </h4>
                <p className="text-xs text-slate-500">
                  Transparansi nilai Sumatif Lingkup Materi, STS, SAS, dan Nilai Akhir
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Tuntas SAS (≥ {settings.kkm})</span>
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ml-2"></span>
                <span>Remedial SAS (&lt; {settings.kkm})</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4 w-10 text-center">No</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    {columns.map((col) => (
                      <th key={col.id} className="py-3 px-3 text-center">
                        {col.label}
                      </th>
                    ))}
                    {stsSasSummary?.available && (
                      <th className="py-3 px-3 text-center whitespace-nowrap">
                        Tren STS → SAS
                      </th>
                    )}
                    <th className="py-3 px-4 text-center font-bold bg-slate-100/70">
                      Nilai Akhir
                    </th>
                    <th className="py-3 px-3 text-center">Rata-rata Kelas</th>
                    <th className="py-3 px-3 text-center">KKM</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {subjects.map((subj, index) => {
                    const studentScore =
                      calculateSubjectFinalScore(selectedStudent.id, semester, subj.id, columns, grades) ??
                      0;
                    const stats = calculateSubjectClassStats(
                      subj.id,
                      students,
                      columns,
                      grades,
                      semester,
                      settings.kkm
                    );
                    const sasScore = getSubjectSasScore(
                      selectedStudent.id,
                      semester,
                      subj.id,
                      columns,
                      grades
                    );
                    const isSasRemedial = sasScore !== null && sasScore < settings.kkm;

                    return (
                      <tr
                        key={subj.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSasRemedial ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <td className="py-3.5 px-4 text-center font-medium text-slate-400">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{subj.nama}</span>
                            {subj.isCustom && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm">
                                Muatan Tambahan
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Individual Column Breakdown (Sumatif 1, 2, STS, SAS) */}
                        {columns.map((col) => {
                          const colScore =
                            grades[selectedStudent.id]?.[semester]?.[subj.id]?.[col.id];
                          const hasScore = typeof colScore === 'number';
                          const colBelow = col.id === sasId && hasScore && colScore < settings.kkm;

                          return (
                            <td
                              key={col.id}
                              className={`py-3.5 px-3 text-center tabular-nums font-mono ${
                                colBelow ? 'text-rose-600 font-bold bg-rose-50/60' : 'text-slate-600'
                              }`}
                            >
                              {hasScore ? colScore : '-'}
                            </td>
                          );
                        })}

                        {/* Tren STS → SAS */}
                        {stsSasSummary?.available && (() => {
                          const trendItem = stsSasSummary.items.find(
                            (it) => it.subject.id === subj.id
                          );
                          const delta = trendItem?.delta ?? null;
                          const isUp = delta !== null && delta > 0;
                          const isDown = delta !== null && delta < 0;

                          return (
                            <td className="py-3.5 px-3 text-center whitespace-nowrap">
                              {delta !== null ? (
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-bold font-mono tabular-nums ${
                                    isUp
                                      ? 'text-emerald-700'
                                      : isDown
                                      ? 'text-rose-700'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {isUp ? (
                                    <TrendingUp className="w-3.5 h-3.5" />
                                  ) : isDown ? (
                                    <TrendingDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <Minus className="w-3.5 h-3.5" />
                                  )}
                                  {delta > 0 ? `+${delta}` : delta}{' '}
                                  <span className="font-sans font-medium">
                                    {isUp ? 'Naik' : isDown ? 'Turun' : 'Tetap'}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-300 font-mono">-</span>
                              )}
                            </td>
                          );
                        })()}

                        {/* Nilai Akhir */}
                        <td className="py-3.5 px-4 text-center font-extrabold text-sm tabular-nums font-mono bg-blue-50/60 text-blue-800">
                          {studentScore > 0 ? studentScore : '-'}
                        </td>

                        {/* Class Average */}
                        <td className="py-3.5 px-3 text-center tabular-nums text-slate-500 font-mono">
                          {stats.average}
                        </td>

                        {/* KKM */}
                        <td className="py-3.5 px-3 text-center tabular-nums text-slate-500 font-mono">
                          {settings.kkm}
                        </td>

                        {/* Status Badge (sementara hanya berdasarkan nilai SAS) */}
                        <td className="py-3.5 px-4 text-center">
                          {sasScore === null ? (
                            <span className="text-[11px] text-slate-400 font-mono">-</span>
                          ) : sasScore >= settings.kkm ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Tuntas
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              Remedial
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
