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

    const subjectScoresList: { subject: Subject; score: number }[] = [];

    subjects.forEach((subj) => {
      const finalScore = calculateSubjectFinalScore(student.id, semester, subj.id, columns, grades);
      if (finalScore !== null) {
        subjectAverages[subj.id] = finalScore;
        totalScore += finalScore;
        scoredSubjectCount += 1;
        if (finalScore < kkm) {
          remedialCount += 1;
        }
        subjectScoresList.push({ subject: subj, score: finalScore });
      } else {
        subjectAverages[subj.id] = 0;
      }
    });

    const generalAverage =
      scoredSubjectCount > 0 ? Math.round((totalScore / scoredSubjectCount) * 10) / 10 : 0;

    // Sort to determine top and weak subjects
    const sorted = [...subjectScoresList].sort((a, b) => b.score - a.score);
    const topSubjects = sorted.slice(0, 3);
    const weakSubjects = sorted.filter((s) => s.score < kkm);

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
      if (score < kkm) {
        remedial += 1;
      } else {
        tuntas += 1;
      }
    }
  });

  if (scores.length === 0) {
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

  const highest = Math.max(...scores);
  const lowest = Math.min(...scores);
  const average = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  const completionRate = Math.round((tuntas / scores.length) * 100);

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
