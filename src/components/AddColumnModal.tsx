import React, { useState } from 'react';
import { ColumnDefinition } from '../types';
import { Plus, X, Columns } from 'lucide-react';

interface AddColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (column: ColumnDefinition) => void;
  existingColumns: ColumnDefinition[];
}

export const AddColumnModal: React.FC<AddColumnModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingColumns,
}) => {
  const [label, setLabel] = useState('');
  const [isExam, setIsExam] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      setError('Nama kolom penilaian wajib diisi.');
      return;
    }

    const id = cleanLabel.toLowerCase().replace(/[^a-z0-9]/g, '_');
    if (existingColumns.some((c) => c.id === id || c.label.toLowerCase() === cleanLabel.toLowerCase())) {
      setError('Kolom dengan nama tersebut sudah ada.');
      return;
    }

    onSave({
      id,
      label: cleanLabel,
      isExam,
    });

    setLabel('');
    setIsExam(false);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Columns className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Tambah Kolom Sumatif</h3>
              <p className="text-xs text-slate-500">Tambahkan penilaian sumatif materi atau ujian</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Nama Kolom Penilaian
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Sumatif 3, Sumatif 4, STS, SAS..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              autoFocus
              required
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="isExamCheck"
              checked={isExam}
              onChange={(e) => setIsExam(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <label htmlFor="isExamCheck" className="text-xs text-slate-700 font-medium select-none cursor-pointer">
              Tandai sebagai Ujian Tengah / Akhir Semester (STS / SAS)
            </label>
          </div>

          {error && (
            <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-100">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kolom</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
