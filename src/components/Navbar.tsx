import React from 'react';
import { Semester } from '../types';
import { GraduationCap, ShieldCheck, User, CalendarDays, Lock } from 'lucide-react';

interface NavbarProps {
  currentMode: 'parent' | 'teacher';
  semester: Semester;
  onSemesterChange: (sem: Semester) => void;
  onRequestTeacherMode: () => void;
  onSwitchToParentMode: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  semester,
  onSemesterChange,
  onRequestTeacherMode,
  onSwitchToParentMode,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-none whitespace-nowrap">
              Penilaian Sumatif Kelas 5
            </h1>
            <p className="text-[11px] text-slate-500 font-medium leading-none mt-1">
              Kurikulum Merdeka · SD Negeri Sekar Melati 01
            </p>
          </div>
        </div>

        {/* Zone 2: Semester Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 px-2 flex items-center gap-1.5 hidden sm:inline-flex">
              <CalendarDays className="w-3.5 h-3.5" />
              Semester:
            </span>
            <button
              type="button"
              onClick={() => onSemesterChange('1')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                semester === '1'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semester 1 (Ganjil)
            </button>
            <button
              type="button"
              disabled
              aria-disabled="true"
              title="Semester 2 (Genap) sementara dinonaktifkan"
              className="px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 text-slate-400 bg-slate-100/60 opacity-60 cursor-not-allowed flex items-center gap-1.5 select-none"
            >
              <Lock className="w-3 h-3 shrink-0" />
              <span>Semester 2 (Genap)</span>
            </button>
          </div>
        </div>

        {/* Zone 3: Mode Switcher (Parent vs Teacher) */}
        <div className="flex items-center gap-3 shrink-0">
          {currentMode === 'parent' ? (
            <button
              onClick={onRequestTeacherMode}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Masuk Mode Guru</span>
            </button>
          ) : (
            <button
              onClick={onSwitchToParentMode}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300/80 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <User className="w-4 h-4 text-blue-600" />
              <span>Kembali ke Mode Wali Murid</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
