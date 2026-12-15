import React, { useState } from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
  AppSettings,
} from '../types';
import { GradeEntryTab } from './GradeEntryTab';
import { ClassRecapTab } from './ClassRecapTab';
import { SubjectAnalysisTab } from './SubjectAnalysisTab';
import { StudentModal } from './StudentModal';
import { AddSubjectModal } from './AddSubjectModal';
import { AddColumnModal } from './AddColumnModal';
import { ImportModal } from './ImportModal';
import { ConfirmModal } from './ConfirmModal';
import { downloadExcelTemplate } from '../utils/excel';
import {
  SlidersHorizontal,
  RotateCcw,
  Trash2,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  TableProperties,
  BarChart2,
  FileCheck,
  Share2,
  CloudCheck,
  Copy,
} from 'lucide-react';

interface TeacherPortalProps {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  currentSemester: Semester;
  settings: AppSettings;
  syncState: 'synced' | 'syncing' | 'error';
  onUpdateScore: (studentId: string, subjectId: string, columnId: string, value: number | null) => void;
  onAddColumn: (col: ColumnDefinition) => void;
  onDeleteColumn: (columnId: string) => void;
  onAddStudent: (student: { absen: number; nama: string }) => void;
  onDeleteStudent: (studentId: string) => void;
  onAddSubject: (subject: { nama: string; singkatan: string }) => void;
  onUpdateKKM: (kkm: number) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onImportSuccess: (result: { newStudents: Student[]; updatedGrades: StudentGrades; newColumns?: ColumnDefinition[]; message: string }) => void;
}

export const TeacherPortal: React.FC<TeacherPortalProps> = ({
  students,
  subjects,
  columns,
  grades,
  currentSemester,
  settings,
  syncState,
  onUpdateScore,
  onAddColumn,
  onDeleteColumn,
  onAddStudent,
  onDeleteStudent,
  onAddSubject,
  onUpdateKKM,
  onResetSampleData,
  onClearAllData,
  onImportSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'entry' | 'recap' | 'analysis'>('entry');
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Hapus',
    variant: 'danger',
    onConfirm: () => {},
  });

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleCopyLink = () => {
    const url = window.location.origin + window.location.pathname;
    navigator.clipboard.writeText(url);
    showToast('Link aplikasi berhasil disalin! Siap dibagikan ke WhatsApp orang tua.');
  };

  const handleShareWhatsApp = () => {
    const url = window.location.origin + window.location.pathname;
    const text = encodeURIComponent(
      `Yth. Bapak/Ibu Wali Murid ${settings.className},\nBerikut adalah link Portal Rapor Penilaian Sumatif Peserta Didik ${settings.schoolName}:\n\n${url}\n\nSilakan masukkan Nama Lengkap atau Nomor Absen putra/putri Anda untuk melihat hasil nilai sumatif, grafik capaian, dan ketuntasan KKM.`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleKKMChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      onUpdateKKM(Math.max(10, Math.min(100, val)));
    }
  };

  const handleResetClick = () => {
    setConfirmState({
      isOpen: true,
      title: 'Reset Data Sampel',
      message:
        'Muat ulang seluruh data contoh (sample)? Seluruh perubahan Anda saat ini akan ditimpa dengan data standar.',
      confirmLabel: 'Ya, Reset Data',
      variant: 'warning',
      onConfirm: () => {
        onResetSampleData();
        closeConfirm();
        showToast('Data sampel berhasil dipulihkan!');
      },
    });
  };

  const handleClearAllClick = () => {
    setConfirmState({
      isOpen: true,
      title: 'Hapus Semua Data',
      message:
        'PERINGATAN: Anda akan menghapus seluruh data termasuk daftar murid dan seluruh nilai. Tindakan ini tidak dapat dibatalkan.',
      confirmLabel: 'Ya, Hapus Semua',
      variant: 'danger',
      onConfirm: () => {
        onClearAllData();
        closeConfirm();
        showToast('Seluruh data dan daftar murid telah dikosongkan.');
      },
    });
  };

  const handleRequestDeleteColumn = (columnId: string, columnLabel: string) => {
    setConfirmState({
      isOpen: true,
      title: `Hapus Kolom "${columnLabel}"`,
      message: `Yakin ingin menghapus kolom penilaian "${columnLabel}"? Seluruh nilai pada kolom ini di semua mata pelajaran dan semester akan dibersihkan.`,
      confirmLabel: 'Hapus Kolom',
      variant: 'danger',
      onConfirm: () => {
        onDeleteColumn(columnId);
        closeConfirm();
        showToast(`Kolom "${columnLabel}" berhasil dihapus.`);
      },
    });
  };

  const handleRequestDeleteStudent = (studentId: string, studentName: string) => {
    setConfirmState({
      isOpen: true,
      title: `Hapus Data Murid`,
      message: `Yakin ingin menghapus data murid "${studentName}" beserta seluruh nilainya?`,
      confirmLabel: 'Hapus Murid',
      variant: 'danger',
      onConfirm: () => {
        onDeleteStudent(studentId);
        closeConfirm();
        showToast(`Data murid "${studentName}" berhasil dihapus.`);
      },
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-medium animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP TOOLBAR: KKM Setting & Global Management Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* KKM Setting Input & Cloud Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Batas KKM (Kriteria Ketuntasan)
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  min="50"
                  max="95"
                  value={settings.kkm}
                  onChange={handleKKMChange}
                  className="w-18 py-1 px-2.5 text-center font-bold text-base text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Otomatis sinkron ke seluruh perangkat
                </span>
              </div>
            </div>
          </div>

          {/* Cloud Sync Status Badge */}
          <div className="h-9 w-px bg-slate-200 hidden md:block"></div>
          <div className="hidden md:flex items-center gap-2 text-xs">
            <div className={`w-2.5 h-2.5 rounded-full ${syncState === 'synced' ? 'bg-emerald-500 animate-pulse' : syncState === 'syncing' ? 'bg-amber-500 animate-spin' : 'bg-rose-500'}`}></div>
            <div>
              <span className="font-semibold text-slate-700 block text-[11px]">Database Cloud</span>
              <span className="text-slate-400 text-[10px]">
                {syncState === 'synced' ? 'Tersambung & Real-Time' : syncState === 'syncing' ? 'Menyinkronkan...' : 'Mode Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
          <button
            onClick={() => setIsShareModalOpen(true)}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan ke HP Orang Tua</span>
          </button>
          <button
            onClick={() => downloadExcelTemplate(students, subjects)}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Format Excel</span>
          </button>
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Impor Excel/CSV</span>
          </button>
          <button
            onClick={handleResetClick}
            className="px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data Sampel</span>
          </button>
          <button
            onClick={handleClearAllClick}
            className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua Data</span>
          </button>
        </div>
      </div>

      {/* Mode Guru Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-200/60 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('entry')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'entry'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <TableProperties className="w-4 h-4" />
          <span>Entri Nilai & Sumatif</span>
        </button>

        <button
          onClick={() => setActiveTab('recap')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'recap'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Rekapitulasi Kelas (Absen & Peringkat)</span>
        </button>

        <button
          onClick={() => setActiveTab('analysis')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'analysis'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Dashboard Mata Pelajaran</span>
        </button>
      </div>

      {/* Tab 1: Grade Entry */}
      {activeTab === 'entry' && (
        <GradeEntryTab
          students={students}
          subjects={subjects}
          columns={columns}
          grades={grades}
          currentSemester={currentSemester}
          settings={settings}
          onUpdateScore={onUpdateScore}
          onAddColumn={() => setIsColumnModalOpen(true)}
          onDeleteColumn={handleRequestDeleteColumn}
          onOpenAddStudent={() => setIsStudentModalOpen(true)}
          onDeleteStudent={handleRequestDeleteStudent}
          onOpenAddSubject={() => setIsSubjectModalOpen(true)}
        />
      )}

      {/* Tab 2: Class Recap */}
      {activeTab === 'recap' && (
        <ClassRecapTab
          students={students}
          subjects={subjects}
          columns={columns}
          grades={grades}
          currentSemester={currentSemester}
          settings={settings}
          onOpenImport={() => setIsImportModalOpen(true)}
        />
      )}

      {/* Tab 3: Subject Analysis */}
      {activeTab === 'analysis' && (
        <SubjectAnalysisTab
          students={students}
          subjects={subjects}
          columns={columns}
          grades={grades}
          currentSemester={currentSemester}
          settings={settings}
        />
      )}

      {/* Modals */}
      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSave={onAddStudent}
        initialAbsen={students.length + 1}
      />

      <AddSubjectModal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        onSave={onAddSubject}
      />

      <AddColumnModal
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        onSave={onAddColumn}
        existingColumns={columns}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={(res) => {
          onImportSuccess(res);
          showToast(res.message);
        }}
        currentStudents={students}
        subjects={subjects}
        columns={columns}
        currentGrades={grades}
        currentSemester={currentSemester}
      />

      {/* Share to Parents Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-base">Bagikan ke HP Orang Tua</h3>
                  <p className="text-xs text-slate-500">Kirim tautan portal rapor langsung ke wali murid</p>
                </div>
              </div>
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-blue-900 space-y-1">
                <p className="font-bold">Database Cloud Online Aktif!</p>
                <p className="text-blue-700">
                  Orang tua cukup membuka tautan di HP mereka, lalu mengetikkan <strong>Nama Murid</strong> atau <strong>No. Absen</strong> untuk melihat nilai. Nilai yang Anda input akan langsung muncul di HP orang tua secara otomatis.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tautan Aplikasi Web
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={window.location.origin + window.location.pathname}
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-600 font-mono select-all focus:outline-none"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleShareWhatsApp}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Kirim Pesan via WhatsApp</span>
                </button>
              </div>

              <div className="text-center">
                <p className="text-[11px] text-slate-400">
                  Mode Guru dilindungi kata sandi, orang tua tidak dapat mengubah atau mengedit nilai.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* In-app Confirmation Modal for Delete & Reset actions */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
};
