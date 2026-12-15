import { Student, Subject, ColumnDefinition, StudentGrades, Semester, StudentSummary } from '../types';

/**
 * Calculate the average score for a student in a specific subject and semester.
 */
export function calculateSubjectFinalScore(
  studentId: string,
  semester: Semester,
  subjectId: string,
  columns: ColumnDefinition[],
  grades: StudentGrades
): number | null {
  const studentGrades = grades[studentId]?.[semester]?.[subjectId];
  if (!studentGrades) return null;

  const validScores: number[] = [];
  columns.forEach((col) => {
    const val = studentGrades[col.id];
    if (typeof val === 'number' && !isNaN(val)) {
      validScores.push(val);
    }
  });

  if (validScores.length === 0) return null;
  const sum = validScores.reduce((acc, curr) => acc + curr, 0);
  return Math.round((sum / validScores.length) * 10) / 10;
}

/**
 * Calculate overall summary for all students in a class.
 */
export function calculateClassSummaries(
  students: Student[],
  subjects: Subject[],
  columns: ColumnDefinition[],
  grades: StudentGrades,
  semester: Semester,
  kkm: number
): StudentSummary[] {
  const summaries: Omit<StudentSummary, 'rank'>[] = students.map((student) => {
    const subjectAverages: Record<string, number> = {};
    let totalScore = 0;
    let scoredSubjectCount = 0;
    let remedialCount = 0;
    const weakSubjects: { subject: Subject; score: number }[] = [];

    const subjectScoresList: { subject: Subject; score: number }[] = [];

    subjects.forEach((subj) => {
      const finalScore = calculateSubjectFinalScore(student.id, semester, subj.id, columns, grades);
      if (finalScore !== null) {
        subjectAverages[subj.id] = finalScore;
        totalScore += finalScore;
        scoredSubjectCount += 1;
        subjectScoresList.push({ subject: subj, score: finalScore });
      } else {
        subjectAverages[subj.id] = 0;
      }

      // Status remedial sementara hanya berlaku pada nilai SAS saja
      const sasScore = getSubjectSasScore(student.id, semester, subj.id, columns, grades);
      if (sasScore !== null && sasScore < kkm) {
        remedialCount += 1;
        weakSubjects.push({ subject: subj, score: sasScore });
      }
    });

    const generalAverage =
      scoredSubjectCount > 0 ? Math.round((totalScore / scoredSubjectCount) * 10) / 10 : 0;

    // Sort to determine top subjects; weakSubjects are strictly SAS < kkm
    const sorted = [...subjectScoresList].sort((a, b) => b.score - a.score);
    const topSubjects = sorted.slice(0, 3);
    weakSubjects.sort((a, b) => a.score - b.score);

    return {
      student,
      subjectAverages,
      generalAverage,
      remedialCount,
      topSubjects,
      weakSubjects,
    };
  });

  // Calculate ranks based on generalAverage descending
  const sortedByAverage = [...summaries].sort((a, b) => b.generalAverage - a.generalAverage);
  const ranksMap = new Map<string, number>();

  let currentRank = 1;
  sortedByAverage.forEach((s, idx) => {
    if (idx > 0 && s.generalAverage < sortedByAverage[idx - 1].generalAverage) {
      currentRank = idx + 1;
    }
    ranksMap.set(s.student.id, currentRank);
  });

  return summaries.map((s) => ({
    ...s,
    rank: ranksMap.get(s.student.id) || 1,
  }));
}

/**
 * Calculate class-wide analytics for a specific subject
 */
export function calculateSubjectClassStats(
  subjectId: string,
  students: Student[],
  columns: ColumnDefinition[],
  grades: StudentGrades,
  semester: Semester,
  kkm: number
) {
  const scores: number[] = [];
  let remedial = 0;
  let tuntas = 0;

  students.forEach((std) => {
    const score = calculateSubjectFinalScore(std.id, semester, subjectId, columns, grades);
    if (score !== null) {
      scores.push(score);
    }

    // Status tuntas & remedial sementara hanya berlaku pada nilai SAS saja
    const sasScore = getSubjectSasScore(std.id, semester, subjectId, columns, grades);
    if (sasScore !== null) {
      if (sasScore < kkm) {
        remedial += 1;
      } else {
        tuntas += 1;
      }
    }
  });

  if (scores.length === 0 && tuntas === 0 && remedial === 0) {
    return {
      average: 0,
      highest: 0,
      lowest: 0,
      totalStudents: 0,
      tuntas: 0,
      remedial: 0,
      completionRate: 0,
    };
  }

  const highest = scores.length > 0 ? Math.max(...scores) : 0;
  const lowest = scores.length > 0 ? Math.min(...scores) : 0;
  const average =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : 0;
  const sasTotal = tuntas + remedial;
  const completionRate = sasTotal > 0 ? Math.round((tuntas / sasTotal) * 100) : 0;

  return {
    average,
    highest,
    lowest,
    totalStudents: scores.length,
    tuntas,
    remedial,
    completionRate,
  };
}

export interface ExamColumnIds {
  stsId: string | null;
  sasId: string | null;
}

const normalizeColKey = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');

const round1 = (value: number) => Math.round(value * 10) / 10;

export function getExamColumnIds(columns: ColumnDefinition[]): ExamColumnIds {
  const stsCol = columns.find(
    (c) => normalizeColKey(c.id) === 'sts' || normalizeColKey(c.label) === 'sts'
  );
  const sasCol = columns.find(
    (c) => normalizeColKey(c.id) === 'sas' || normalizeColKey(c.label) === 'sas'
  );
  return {
    stsId: stsCol ? stsCol.id : null,
    sasId: sasCol ? sasCol.id : null,
  };
}

/**
 * Retrieve a student's SAS score for a subject/semester, or null if absent.
 */
export function getSubjectSasScore(
  studentId: string,
  semester: Semester,
  subjectId: string,
  columns: ColumnDefinition[],
  grades: StudentGrades
): number | null {
  const { sasId } = getExamColumnIds(columns);
  if (!sasId) return null;
  const val = grades[studentId]?.[semester]?.[subjectId]?.[sasId];
  return typeof val === 'number' && !isNaN(val) ? val : null;
}

export interface StudentStsSasItem {
  subject: Subject;
  sts: number | null;
  sas: number | null;
  delta: number | null;
  status: 'up' | 'down' | 'same' | 'incomplete';
}

export interface StudentStsSasSummary {
  available: boolean;
  items: StudentStsSasItem[];
  avgSts: number | null;
  avgSas: number | null;
  avgDelta: number | null;
  upCount: number;
  downCount: number;
  sameCount: number;
  pairCount: number;
}

export function calculateStudentStsSasSummary(
  studentId: string,
  semester: Semester,
  subjects: Subject[],
  columns: ColumnDefinition[],
  grades: StudentGrades
): StudentStsSasSummary {
  const { stsId, sasId } = getExamColumnIds(columns);
  if (!stsId || !sasId) {
    return {
      available: false,
      items: subjects.map((subject) => ({
        subject,
        sts: null,
        sas: null,
        delta: null,
        status: 'incomplete',
      })),
      avgSts: null,
      avgSas: null,
      avgDelta: null,
      upCount: 0,
      downCount: 0,
      sameCount: 0,
      pairCount: 0,
    };
  }

  let upCount = 0;
  let downCount = 0;
  let sameCount = 0;
  const pairedSts: number[] = [];
  const pairedSas: number[] = [];

  const items: StudentStsSasItem[] = subjects.map((subject) => {
    const subjGrades = grades[studentId]?.[semester]?.[subject.id];
    const rawSts = subjGrades?.[stsId];
    const rawSas = subjGrades?.[sasId];
    const sts = typeof rawSts === 'number' && !isNaN(rawSts) ? rawSts : null;
    const sas = typeof rawSas === 'number' && !isNaN(rawSas) ? rawSas : null;

    if (sts !== null && sas !== null) {
      const delta = round1(sas - sts);
      pairedSts.push(sts);
      pairedSas.push(sas);
      if (delta > 0) {
        upCount += 1;
        return { subject, sts, sas, delta, status: 'up' };
      }
      if (delta < 0) {
        downCount += 1;
        return { subject, sts, sas, delta, status: 'down' };
      }
      sameCount += 1;
      return { subject, sts, sas, delta: 0, status: 'same' };
    }

    return { subject, sts, sas, delta: null, status: 'incomplete' };
  });

  const pairCount = pairedSts.length;
  const avgSts =
    pairCount > 0 ? round1(pairedSts.reduce((a, b) => a + b, 0) / pairCount) : null;
  const avgSas =
    pairCount > 0 ? round1(pairedSas.reduce((a, b) => a + b, 0) / pairCount) : null;
  const avgDelta = avgSts !== null && avgSas !== null ? round1(avgSas - avgSts) : null;

  return {
    available: true,
    items,
    avgSts,
    avgSas,
    avgDelta,
    upCount,
    downCount,
    sameCount,
    pairCount,
  };
}

export interface SubjectStsSasStats {
  available: boolean;
  avgSts: number | null;
  avgSas: number | null;
  avgDelta: number | null;
  remedialSts: number;
  remedialSas: number;
  upCount: number;
  downCount: number;
  sameCount: number;
  pairCount: number;
}

export function calculateSubjectStsSasClassStats(
  subjectId: string,
  students: Student[],
  columns: ColumnDefinition[],
  grades: StudentGrades,
  semester: Semester,
  kkm: number
): SubjectStsSasStats {
  const { stsId, sasId } = getExamColumnIds(columns);
  if (!stsId || !sasId) {
    return {
      available: false,
      avgSts: null,
      avgSas: null,
      avgDelta: null,
      remedialSts: 0,
      remedialSas: 0,
      upCount: 0,
      downCount: 0,
      sameCount: 0,
      pairCount: 0,
    };
  }

  const allSts: number[] = [];
  const allSas: number[] = [];
  const pairedDeltas: number[] = [];
  let remedialSts = 0;
  let remedialSas = 0;
  let upCount = 0;
  let downCount = 0;
  let sameCount = 0;

  students.forEach((std) => {
    const subjGrades = grades[std.id]?.[semester]?.[subjectId];
    const rawSts = subjGrades?.[stsId];
    const rawSas = subjGrades?.[sasId];
    const sts = typeof rawSts === 'number' && !isNaN(rawSts) ? rawSts : null;
    const sas = typeof rawSas === 'number' && !isNaN(rawSas) ? rawSas : null;

    if (sts !== null) {
      allSts.push(sts);
      if (sts < kkm) remedialSts += 1;
    }
    if (sas !== null) {
      allSas.push(sas);
      if (sas < kkm) remedialSas += 1;
    }
    if (sts !== null && sas !== null) {
      const delta = round1(sas - sts);
      pairedDeltas.push(delta);
      if (delta > 0) upCount += 1;
      else if (delta < 0) downCount += 1;
      else sameCount += 1;
    }
  });

  const avgSts =
    allSts.length > 0 ? round1(allSts.reduce((a, b) => a + b, 0) / allSts.length) : null;
  const avgSas =
    allSas.length > 0 ? round1(allSas.reduce((a, b) => a + b, 0) / allSas.length) : null;
  const avgDelta =
    pairedDeltas.length > 0
      ? round1(pairedDeltas.reduce((a, b) => a + b, 0) / pairedDeltas.length)
      : null;

  return {
    available: true,
    avgSts,
    avgSas,
    avgDelta,
    remedialSts,
    remedialSas,
    upCount,
    downCount,
    sameCount,
    pairCount: pairedDeltas.length,
  };
}

