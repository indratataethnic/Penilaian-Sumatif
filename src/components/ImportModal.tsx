import React, { useState, useRef } from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
} from '../types';
import { parseExcelOrCsvFile, downloadExcelTemplate } from '../utils/excel';
import { UploadCloud, FileSpreadsheet, Download, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (result: { newStudents: Student[]; updatedGrades: StudentGrades; newColumns?: ColumnDefinition[]; message: string }) => void;
  currentStudents: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  currentGrades: StudentGrades;
  currentSemester: Semester;
  targetSubjectId?: string;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
  currentStudents,
  subjects,
  columns,
  currentGrades,
  currentSemester,
  targetSubjectId,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleProcessImport = async () => {
    if (!selectedFile) {
      setError('Silakan pilih berkas Excel atau CSV terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await parseExcelOrCsvFile(
        selectedFile,
        currentStudents,
        subjects,
        columns,
        currentGrades,
        currentSemester,
        targetSubjectId
      );

      onImportSuccess(result);
      setSelectedFile(null);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat memproses berkas Excel/CSV.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Impor Data Excel / CSV</h3>
              <p className="text-xs text-slate-500">Mendukung format .xlsx, .xls, dan .csv</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Quick Notice */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-800">
              Informasi Kecocokan Kolom:
            </p>
            <p>
              • Sistem mencocokkan nilai berdasarkan <strong>No. Absen</strong> atau <strong>Nama Murid</strong>.
            </p>
            <p>
              • Jika data murid masih kosong, sistem akan <strong>otomatis mendaftarkan</strong> murid baru beserta nilainya.
            </p>
          </div>

          {/* Download Template shortcuts */}
          <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl space-y-2.5">
            <div className="text-xs text-blue-900">
              <p className="font-semibold">Belum punya format Excel?</p>
              <p className="text-blue-700">Unduh format gabungan <strong>STS & SAS</strong>, atau pilih khusus <strong>STS</strong> / <strong>SAS</strong> saja.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadExcelTemplate(currentStudents, subjects, 'sts')}
                className="px-3 py-1.5 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Format STS</span>
              </button>
              <button
                type="button"
                onClick={() => downloadExcelTemplate(currentStudents, subjects, 'sas')}
                className="px-3 py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Format SAS</span>
              </button>
              <button
                type="button"
                onClick={() => downloadExcelTemplate(currentStudents, subjects, 'all')}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Format STS & SAS</span>
              </button>
            </div>
          </div>

          {/* Drag & Drop / File Input Box */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              selectedFile
                ? 'border-emerald-400 bg-emerald-50/30'
                : 'border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/20'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />
            {selectedFile ? (
              <div className="flex flex-col items-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-slate-900">{selectedFile.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Klik untuk mengganti berkas
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <UploadCloud className="w-10 h-10 text-slate-400 mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Klik untuk memilih file Excel / CSV
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Format didukung: .xlsx, .xls, .csv
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleProcessImport}
              disabled={!selectedFile || loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:pointer-events-none rounded-lg shadow-xs transition-colors flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Mulai Impor</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
