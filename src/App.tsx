import React, { useState, useEffect, useRef } from 'react';
import {
  Student,
  Subject,
  ColumnDefinition,
  StudentGrades,
  Semester,
  AppSettings,
} from './types';
import {
  loadStoredData,
  saveStoredData,
  getFreshSampleData,
  AppStoredData,
} from './utils/storage';
import { subscribeToCloudData, saveToCloud } from './utils/cloudSync';
import { testFirestoreConnection } from './firebase';
import { Navbar } from './components/Navbar';
import { ParentPortal } from './components/ParentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { PasswordModal } from './components/PasswordModal';

export default function App() {
  const [data, setData] = useState<AppStoredData>(() => loadStoredData());
  const [currentMode, setCurrentMode] = useState<'parent' | 'teacher'>('parent');
  const [currentSemester, setCurrentSemester] = useState<Semester>('1');
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [syncState, setSyncState] = useState<'synced' | 'syncing' | 'error'>('syncing');
  const dataRef = useRef<AppStoredData>(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Initialize Cloud Sync & Test Connection on Mount
  useEffect(() => {
    testFirestoreConnection();

    const unsubscribe = subscribeToCloudData(
      (cloudData) => {
        dataRef.current = cloudData;
        setData(cloudData);
      },
      (state) => {
        setSyncState(state);
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  // Helper to persist updates immediately to local storage and sync to cloud outside state updater
  const commitDataChange = (updater: (prev: AppStoredData) => AppStoredData) => {
    const next = updater(dataRef.current);
    dataRef.current = next;
    saveStoredData(next);
    setData(next);
    setSyncState('syncing');
    saveToCloud(next)
      .then(() => setSyncState('synced'))
      .catch((e) => {
        console.error('Cloud save error:', e);
        setSyncState('error');
      });
  };

  // Handler: Update score
  const handleUpdateScore = (
    studentId: string,
    subjectId: string,
    columnId: string,
    value: number | null
  ) => {
    commitDataChange((prev) => {
      const updatedGrades: StudentGrades = JSON.parse(JSON.stringify(prev.grades));
      if (!updatedGrades[studentId]) {
        updatedGrades[studentId] = { '1': {}, '2': {} };
      }
      if (!updatedGrades[studentId][currentSemester]) {
        updatedGrades[studentId][currentSemester] = {};
      }
      if (!updatedGrades[studentId][currentSemester][subjectId]) {
        updatedGrades[studentId][currentSemester][subjectId] = {};
      }

      updatedGrades[studentId][currentSemester][subjectId][columnId] = value;

      return {
        ...prev,
        grades: updatedGrades,
      };
    });
  };

  // Handler: Add new column
  const handleAddColumn = (col: ColumnDefinition) => {
    commitDataChange((prev) => {
      if (prev.columns.some((c) => c.id === col.id)) return prev;
      return {
        ...prev,
        columns: [...prev.columns, col],
      };
    });
  };

  // Handler: Delete column (flexible, including STS & SAS)
  const handleDeleteColumn = (columnId: string) => {
    commitDataChange((prev) => {
      const newColumns = prev.columns.filter((c) => c.id !== columnId);
      const updatedGrades: StudentGrades = JSON.parse(JSON.stringify(prev.grades));

      // Clean up values in grades for this column
      Object.keys(updatedGrades).forEach((stdId) => {
        (['1', '2'] as const).forEach((sem) => {
          Object.keys(updatedGrades[stdId]?.[sem] || {}).forEach((subjId) => {
            if (updatedGrades[stdId][sem][subjId]?.[columnId] !== undefined) {
              delete updatedGrades[stdId][sem][subjId][columnId];
            }
          });
        });
      });

      return {
        ...prev,
        columns: newColumns,
        grades: updatedGrades,
      };
    });
  };

  // Handler: Add new student
  const handleAddStudent = (studentData: { absen: number; nama: string }) => {
    commitDataChange((prev) => {
      const newStudent: Student = {
        id: `std-${Date.now()}`,
        absen: studentData.absen,
        nama: studentData.nama,
      };
      const updatedStudents = [...prev.students, newStudent].sort((a, b) => a.absen - b.absen);

      const updatedGrades: StudentGrades = JSON.parse(JSON.stringify(prev.grades));
      updatedGrades[newStudent.id] = { '1': {}, '2': {} };

      return {
        ...prev,
        students: updatedStudents,
        grades: updatedGrades,
      };
    });
  };

  // Handler: Delete student (confirmation is handled via in-app ConfirmModal)
  const handleDeleteStudent = (studentId: string) => {
    commitDataChange((prev) => {
      const updatedStudents = prev.students.filter((s) => s.id !== studentId);
      const updatedGrades = { ...prev.grades };
      delete updatedGrades[studentId];

      return {
        ...prev,
        students: updatedStudents,
        grades: updatedGrades,
      };
    });
  };

  // Handler: Add custom subject
  const handleAddSubject = (newSubj: { nama: string; singkatan: string }) => {
    commitDataChange((prev) => {
      const id = newSubj.nama.toLowerCase().replace(/[^a-z0-9]/g, '_');
      if (prev.subjects.some((s) => s.id === id || s.nama.toLowerCase() === newSubj.nama.toLowerCase())) {
        return prev;
      }
      const subjectObj: Subject = {
        id,
        nama: newSubj.nama,
        singkatan: newSubj.singkatan,
        isCustom: true,
      };
      return {
        ...prev,
        subjects: [...prev.subjects, subjectObj],
      };
    });
  };

  // Handler: Update KKM
  const handleUpdateKKM = (kkm: number) => {
    commitDataChange((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        kkm,
      },
    }));
  };

  // Handler: Reset to sample data
  const handleResetSampleData = () => {
    const fresh = getFreshSampleData();
    commitDataChange(() => fresh);
  };

  // Handler: Clear all data including students
  const handleClearAllData = () => {
    commitDataChange((prev) => ({
      ...prev,
      students: [],
      grades: {},
    }));
  };

  // Handler: Import success from Excel/CSV
  const handleImportSuccess = (result: {
    newStudents: Student[];
    updatedGrades: StudentGrades;
    newColumns?: ColumnDefinition[];
    message: string;
  }) => {
    commitDataChange((prev) => ({
      ...prev,
      students: result.newStudents,
      grades: result.updatedGrades,
      columns: result.newColumns || prev.columns,
    }));
  };

  // Semester 2 is temporarily disabled
  const handleSemesterChange = (sem: Semester) => {
    if (sem === '1') {
      setCurrentSemester('1');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      {/* Top Navbar adhering to Top Bar Contract */}
      <Navbar
        currentMode={currentMode}
        semester={currentSemester}
        onSemesterChange={handleSemesterChange}
        onRequestTeacherMode={() => setIsPasswordModalOpen(true)}
        onSwitchToParentMode={() => setCurrentMode('parent')}
      />

      {/* Main View Area */}
      <main className="flex-1">
        {currentMode === 'parent' ? (
          <ParentPortal
            students={data.students}
            subjects={data.subjects}
            columns={data.columns}
            grades={data.grades}
            semester={currentSemester}
            settings={data.settings}
          />
        ) : (
          <TeacherPortal
            students={data.students}
            subjects={data.subjects}
            columns={data.columns}
            grades={data.grades}
            currentSemester={currentSemester}
            settings={data.settings}
            syncState={syncState}
            onUpdateScore={handleUpdateScore}
            onAddColumn={handleAddColumn}
            onDeleteColumn={handleDeleteColumn}
            onAddStudent={handleAddStudent}
            onDeleteStudent={handleDeleteStudent}
            onAddSubject={handleAddSubject}
            onUpdateKKM={handleUpdateKKM}
            onResetSampleData={handleResetSampleData}
            onClearAllData={handleClearAllData}
            onImportSuccess={handleImportSuccess}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            {data.settings.schoolName} · Sistem Penilaian Sumatif Kurikulum Merdeka {data.settings.className}
          </p>
          <p className="text-slate-400">
            Wali Kelas: {data.settings.teacherName} · Tahun Ajaran {data.settings.academicYear} · KKM: {data.settings.kkm}
          </p>
        </div>
      </footer>

      {/* Password Modal for Teacher Mode Authentication */}
      <PasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onSuccess={() => setCurrentMode('teacher')}
      />
    </div>
  );
}
