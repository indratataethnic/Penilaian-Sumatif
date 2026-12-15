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

export function loadStoredData(): AppStoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && parsed.grades) {
        return {
          students: parsed.students,
          subjects: parsed.subjects || DEFAULT_SUBJECTS,
          columns: parsed.columns || DEFAULT_COLUMNS,
          grades: parsed.grades,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        };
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
