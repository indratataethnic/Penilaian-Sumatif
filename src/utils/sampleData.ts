import { Student, Subject, ColumnDefinition, StudentGrades, AppSettings } from '../types';

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'pabp', nama: 'Pendidikan Agama & Budi Pekerti', singkatan: 'PABP' },
  { id: 'pancasila', nama: 'Pendidikan Pancasila', singkatan: 'PP' },
  { id: 'bindo', nama: 'Bahasa Indonesia', singkatan: 'B.INDO' },
  { id: 'matematika', nama: 'Matematika', singkatan: 'MTK' },
  { id: 'ipas', nama: 'IPAS', singkatan: 'IPAS' },
  { id: 'seni_musik', nama: 'Seni Musik', singkatan: 'S.MUSIK' },
  { id: 'seni_rupa', nama: 'Seni Rupa', singkatan: 'S.RUPA' },
  { id: 'pjok', nama: 'PJOK', singkatan: 'PJOK' },
  { id: 'binggris', nama: 'Bahasa Inggris', singkatan: 'B.ING' },
  { id: 'bjawa', nama: 'Bahasa Jawa', singkatan: 'B.JAWA' },
];

export const DEFAULT_COLUMNS: ColumnDefinition[] = [
  { id: 'sumatif_1', label: 'Sumatif 1' },
  { id: 'sumatif_2', label: 'Sumatif 2' },
  { id: 'sts', label: 'STS', isExam: true },
  { id: 'sas', label: 'SAS', isExam: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  kkm: 75,
  schoolName: 'SD Negeri Sekar Melati 01',
  className: 'Kelas 5-A',
  academicYear: '2025/2026',
  teacherName: 'Siti Rahmawati, S.Pd.',
  headmasterName: 'Drs. Bambang Sudarsono, M.Pd.',
};

export const INITIAL_STUDENTS: Student[] = [
  { id: 'std-1', absen: 1, nama: 'Aditya Pratama' },
  { id: 'std-2', absen: 2, nama: 'Aisyah Putri Azzahra' },
  { id: 'std-3', absen: 3, nama: 'Bagus Setiawan' },
  { id: 'std-4', absen: 4, nama: 'Cantika Dewi Lestari' },
  { id: 'std-5', absen: 5, nama: 'Daffa Rizky Ramadhan' },
  { id: 'std-6', absen: 6, nama: 'Fadhil Arkananta' },
  { id: 'std-7', absen: 7, nama: 'Gita Nirmala Sari' },
  { id: 'std-8', absen: 8, nama: 'Haikal Zaky Kurniawan' },
  { id: 'std-9', absen: 9, nama: 'Indah Permata Sari' },
  { id: 'std-10', absen: 10, nama: 'Kevina Aurelia' },
  { id: 'std-11', absen: 11, nama: 'Muhammad Rayhan' },
  { id: 'std-12', absen: 12, nama: 'Nabila Syakira' },
  { id: 'std-13', absen: 13, nama: 'Putra Bayu Samudra' },
  { id: 'std-14', absen: 14, nama: 'Rania Khadijah' },
  { id: 'std-15', absen: 15, nama: 'Yoga Saputra' },
];

// Generate consistent realistic initial sample grades
export function generateSampleGrades(
  students: Student[],
  subjects: Subject[],
  columns: ColumnDefinition[]
): StudentGrades {
  const grades: StudentGrades = {};

  // Baseline performance profile for each student
  const basePerformance: Record<string, { base: number; strengths: string[]; weaknesses: string[] }> = {
    'std-1': { base: 84, strengths: ['matematika', 'ipas'], weaknesses: ['seni_rupa'] },
    'std-2': { base: 91, strengths: ['bindo', 'pabp', 'seni_musik'], weaknesses: [] },
    'std-3': { base: 73, strengths: ['pjok'], weaknesses: ['matematika', 'binggris'] }, // has remedial
    'std-4': { base: 88, strengths: ['binggris', 'seni_rupa', 'bindo'], weaknesses: [] },
    'std-5': { base: 80, strengths: ['ipas', 'pjok'], weaknesses: ['bjawa'] },
    'std-6': { base: 86, strengths: ['matematika', 'ipas'], weaknesses: [] },
    'std-7': { base: 74, strengths: ['seni_musik', 'pabp'], weaknesses: ['matematika'] }, // slight remedial
    'std-8': { base: 82, strengths: ['pjok', 'bjawa'], weaknesses: ['pancasila'] },
    'std-9': { base: 89, strengths: ['pabp', 'bindo', 'matematika'], weaknesses: [] },
    'std-10': { base: 78, strengths: ['seni_rupa'], weaknesses: ['ipas'] },
    'std-11': { base: 92, strengths: ['matematika', 'ipas', 'pancasila', 'binggris'], weaknesses: [] }, // top student
    'std-12': { base: 85, strengths: ['bindo', 'seni_musik'], weaknesses: [] },
    'std-13': { base: 72, strengths: ['pjok'], weaknesses: ['matematika', 'bjawa', 'bindo'] }, // multiple remedial
    'std-14': { base: 87, strengths: ['pancasila', 'pabp', 'binggris'], weaknesses: [] },
    'std-15': { base: 79, strengths: ['pjok', 'seni_rupa'], weaknesses: ['matematika'] },
  };

  students.forEach((student) => {
    grades[student.id] = {
      '1': {},
      '2': {},
    };

    const prof = basePerformance[student.id] || { base: 80, strengths: [], weaknesses: [] };

    (['1', '2'] as const).forEach((sem) => {
      subjects.forEach((subj) => {
        grades[student.id][sem][subj.id] = {};

        let subjectBase = prof.base;
        if (prof.strengths.includes(subj.id)) subjectBase += 6;
        if (prof.weaknesses.includes(subj.id)) subjectBase -= 11;
        if (sem === '2') subjectBase += 1; // slight progress in sem 2

        columns.forEach((col, idx) => {
          // Add small variation per column
          const noise = ((student.absen * 7 + idx * 13 + subj.id.length * 3) % 9) - 4;
          let score = Math.round(subjectBase + noise);
          score = Math.max(55, Math.min(98, score));
          grades[student.id][sem][subj.id][col.id] = score;
        });
      });
    });
  });

  return grades;
}
