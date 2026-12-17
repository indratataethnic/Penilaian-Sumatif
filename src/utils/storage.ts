import { Student, Subject, ColumnDefinition, StudentGrades, AppSettings } from '../types';
import {
  DEFAULT_SUBJECTS,
  DEFAULT_COLUMNS,
  DEFAULT_SETTINGS,
  INITIAL_STUDENTS,
  generateSampleGrades,
} from './sampleData';

const STORAGE_KEY = 'penilaian_sd_kelas5_v1_store';

export interface AppStoredData {
  students: Student[];
  subjects: Subject[];
  columns: ColumnDefinition[];
  grades: StudentGrades;
  settings: AppSettings;
}

const OLD_ART_IDS = ['seni_musik', 'seni_rupa'];
const SENI_BUDAYA_SUBJECT: Subject = {
  id: 'seni_budaya',
  nama: 'Seni Budaya',
  singkatan: 'S.BUD',
};

/**
 * Migrate legacy separate Seni Musik & Seni Rupa subjects into Seni Budaya,
 * averaging any existing scores per assessment column so no grades are lost.
 */
export function migrateSubjectsData(data: AppStoredData): {
  data: AppStoredData;
  migrated: boolean;
} {
  const hasLegacySubject = data.subjects.some((s) => OLD_ART_IDS.includes(s.id));
  const hasLegacyGrades = Object.values(data.grades || {}).some((semMap) =>
    (['1', '2'] as const).some(
      (sem) => semMap?.[sem]?.seni_musik !== undefined || semMap?.[sem]?.seni_rupa !== undefined
    )
  );

  const currentSettings = data.settings || DEFAULT_SETTINGS;
  const needsSchoolMigration =
    currentSettings.schoolName === 'SD Negeri Sekar Melati 01' ||
    currentSettings.className === 'Kelas 5-A' ||
    !currentSettings.teacherName ||
    currentSettings.teacherName === 'Siti Rahmawati, S.Pd.' ||
    !currentSettings.academicYear ||
    currentSettings.academicYear === '2025/2026';

  if (!hasLegacySubject && !hasLegacyGrades && !needsSchoolMigration) {
    return { data, migrated: false };
  }

  const newSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...currentSettings,
    schoolName:
      currentSettings.schoolName === 'SD Negeri Sekar Melati 01'
        ? 'UPT SDN Karanganyar'
        : currentSettings.schoolName,
    className:
      currentSettings.className === 'Kelas 5-A'
        ? 'Kelas 5A'
        : currentSettings.className,
    teacherName:
      !currentSettings.teacherName || currentSettings.teacherName === 'Siti Rahmawati, S.Pd.'
        ? 'Indartha Meiputra, S.Pd.'
        : currentSettings.teacherName,
    academicYear:
      !currentSettings.academicYear || currentSettings.academicYear === '2025/2026'
        ? '2026/2027'
        : currentSettings.academicYear,
  };

  let newSubjects = data.subjects;
  let newGrades = data.grades;

  if (hasLegacySubject || hasLegacyGrades) {
    // Merge subject list keeping position of the first art subject
    const hasSeniBudaya = data.subjects.some((s) => s.id === SENI_BUDAYA_SUBJECT.id);
    let inserted = hasSeniBudaya;
    newSubjects = [];

    for (const subj of data.subjects) {
      if (OLD_ART_IDS.includes(subj.id)) {
        if (!inserted) {
          newSubjects.push(SENI_BUDAYA_SUBJECT);
          inserted = true;
        }
        continue;
      }
      newSubjects.push(subj);
    }

    // Merge grades per student, semester, and column
    newGrades = JSON.parse(JSON.stringify(data.grades || {}));
    Object.keys(newGrades).forEach((stdId) => {
      (['1', '2'] as const).forEach((sem) => {
        const semGrades = newGrades[stdId]?.[sem];
        if (!semGrades) return;

        const musik = semGrades.seni_musik;
        const rupa = semGrades.seni_rupa;
        if (musik || rupa) {
          const merged: Record<string, number | null> = { ...(semGrades.seni_budaya || {}) };
          const colIds = new Set<string>([
            ...Object.keys(musik || {}),
            ...Object.keys(rupa || {}),
          ]);

          colIds.forEach((colId) => {
            if (typeof merged[colId] === 'number') return;
            const values: number[] = [];
            if (typeof musik?.[colId] === 'number' && !isNaN(musik[colId] as number)) {
              values.push(musik[colId] as number);
            }
            if (typeof rupa?.[colId] === 'number' && !isNaN(rupa[colId] as number)) {
              values.push(rupa[colId] as number);
            }
            if (values.length > 0) {
              const avg = values.reduce((a, b) => a + b, 0) / values.length;
              merged[colId] = Math.round(avg * 10) / 10;
            }
          });

          semGrades.seni_budaya = merged;
          delete semGrades.seni_musik;
          delete semGrades.seni_rupa;
        }
      });
    });
  }

  return {
    data: {
      ...data,
      subjects: newSubjects,
      grades: newGrades,
      settings: newSettings,
    },
    migrated: true,
  };
}

export function loadStoredData(): AppStoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && parsed.grades) {
        const loaded: AppStoredData = {
          students: parsed.students,
          subjects: parsed.subjects || DEFAULT_SUBJECTS,
          columns: parsed.columns || DEFAULT_COLUMNS,
          grades: parsed.grades,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        };
        const { data: migratedData, migrated } = migrateSubjectsData(loaded);
        if (migrated) {
          saveStoredData(migratedData);
        }
        return migratedData;
      }
    }
  } catch (e) {
    console.error('Error loading stored assessment data:', e);
  }

  // Fallback to fresh initial sample data
  const initialGrades = generateSampleGrades(INITIAL_STUDENTS, DEFAULT_SUBJECTS, DEFAULT_COLUMNS);
  const initialData: AppStoredData = {
    students: INITIAL_STUDENTS,
    subjects: DEFAULT_SUBJECTS,
    columns: DEFAULT_COLUMNS,
    grades: initialGrades,
    settings: DEFAULT_SETTINGS,
  };
  saveStoredData(initialData);
  return initialData;
}

export function saveStoredData(data: AppStoredData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving assessment data:', e);
  }
}

export function getFreshSampleData(): AppStoredData {
  const initialGrades = generateSampleGrades(INITIAL_STUDENTS, DEFAULT_SUBJECTS, DEFAULT_COLUMNS);
  return {
    students: INITIAL_STUDENTS,
    subjects: DEFAULT_SUBJECTS,
    columns: DEFAULT_COLUMNS,
    grades: initialGrades,
    settings: DEFAULT_SETTINGS,
  };
}
