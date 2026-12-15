export type Semester = '1' | '2';

export interface Student {
  id: string;
  absen: number;
  nama: string;
}

export interface Subject {
  id: string;
  nama: string;
  singkatan: string;
  isCustom?: boolean;
}

export interface ColumnDefinition {
  id: string; // e.g. 'sumatif_1', 'sumatif_2', 'sts', 'sas'
  label: string; // e.g. 'Sumatif 1', 'STS', 'SAS'
  weight?: number;
  isExam?: boolean; // true for sts/sas
}

// Student grades structure:
// grades[studentId][semester][subjectId][columnId] = number | undefined
export type StudentGrades = Record<
  string, // studentId
  Record<
    Semester,
    Record<
      string, // subjectId
      Record<string, number | null> // columnId -> score
    >
  >
>;

export interface AppSettings {
  kkm: number;
  schoolName: string;
  className: string;
  academicYear: string;
  teacherName: string;
  headmasterName: string;
}

export interface StudentSummary {
  student: Student;
  subjectAverages: Record<string, number>;
  generalAverage: number;
  remedialCount: number;
  rank: number;
  topSubjects: { subject: Subject; score: number }[];
  weakSubjects: { subject: Subject; score: number }[];
}
