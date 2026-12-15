import * as XLSX from 'xlsx';
import { Student, Subject, ColumnDefinition, StudentGrades, Semester } from '../types';
import { calculateClassSummaries, getExamColumnIds } from './calculations';

export type ExcelTemplateMode = 'all' | 'sts' | 'sas';

/**
 * Generate and download single-sheet Excel template for all subjects (STS & SAS, STS only, or SAS only)
 */
export function downloadExcelTemplate(
  students: Student[],
  subjects: Subject[],
  mode: ExcelTemplateMode = 'all'
) {
  const getSubjectHeaders = (s: Subject) => {
    if (mode === 'sts') return [`${s.nama} - STS`];
    if (mode === 'sas') return [`${s.nama} - SAS`];
    return [`${s.nama} - STS`, `${s.nama} - SAS`];
  };

  const subjectExamHeaders = subjects.flatMap(getSubjectHeaders);

  // Header row: Absen, Nama Murid, then exam columns for every subject
  const headers = ['No. Absen', 'Nama Murid', ...subjectExamHeaders];

  // Rows with student names or sample placeholder rows if empty
  const rows =
    students.length > 0
      ? students.map((std) => {
          const rowData: Record<string, string | number> = {
            'No. Absen': std.absen,
            'Nama Murid': std.nama,
          };
          subjects.forEach((subj) => {
            if (mode === 'all' || mode === 'sts') rowData[`${subj.nama} - STS`] = '';
            if (mode === 'all' || mode === 'sas') rowData[`${subj.nama} - SAS`] = '';
          });
          return rowData;
        })
      : [
          {
            'No. Absen': 1,
            'Nama Murid': 'Contoh Siswa 1',
            ...Object.fromEntries(
              subjects.flatMap((s) => {
                const entries: [string, number][] = [];
                if (mode === 'all' || mode === 'sts') entries.push([`${s.nama} - STS`, 85]);
                if (mode === 'all' || mode === 'sas') entries.push([`${s.nama} - SAS`, 88]);
                return entries;
              })
            ),
          },
          {
            'No. Absen': 2,
            'Nama Murid': 'Contoh Siswa 2',
            ...Object.fromEntries(
              subjects.flatMap((s) => {
                const entries: [string, number][] = [];
                if (mode === 'all' || mode === 'sts') entries.push([`${s.nama} - STS`, 78]);
                if (mode === 'all' || mode === 'sas') entries.push([`${s.nama} - SAS`, 80]);
                return entries;
              })
            ),
          },
        ];

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });

  // Column width styling
  const colWidths = [
    { wch: 10 }, // No. Absen
    { wch: 26 }, // Nama Murid
    ...subjectExamHeaders.map((h) => ({ wch: Math.max(18, h.length + 2) })),
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  const modeLabel = mode === 'sts' ? 'STS' : mode === 'sas' ? 'SAS' : 'STS_SAS';
  const sheetTitle = mode === 'sts' ? 'Format Nilai STS' : mode === 'sas' ? 'Format Nilai SAS' : 'Format Nilai Kelas 5';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetTitle);

  XLSX.writeFile(workbook, `Format_Nilai_${modeLabel}_Kelas5_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export STS-only or SAS-only scores across all subjects to a standalone Excel file.
 * Uses "<Mapel> - STS" / "<Mapel> - SAS" headers so the exported sheet can also be re-imported cleanly.
 */
export function exportExamScoresToExcel(
  examType: 'sts' | 'sas',
  students: Student[],
  subjects: Subject[],
  columns: ColumnDefinition[],
  grades: StudentGrades,
  semester: Semester,
  kkm: number,
  className: string
) {
  const { stsId, sasId } = getExamColumnIds(columns);
  const examColId = examType === 'sts' ? stsId : sasId;
  const label = examType.toUpperCase();

  const sortedStudents = [...students].sort((a, b) => a.absen - b.absen);

  const computed = sortedStudents.map((std) => {
    const scoresBySubj: Record<string, number | null> = {};
    const validScores: number[] = [];
    let remedialCount = 0;

    subjects.forEach((subj) => {
      const raw = examColId ? grades[std.id]?.[semester]?.[subj.id]?.[examColId] : undefined;
      const val = typeof raw === 'number' && !isNaN(raw) ? raw : null;
      scoresBySubj[subj.id] = val;
      if (val !== null) {
        validScores.push(val);
        if (examType === 'sas' && val < kkm) {
          remedialCount += 1;
        }
      }
    });

    const avg =
      validScores.length > 0
        ? Math.round((validScores.reduce((acc, v) => acc + v, 0) / validScores.length) * 10) / 10
        : null;

    return {
      student: std,
      scoresBySubj,
      avg,
      remedialCount,
      hasAnyScore: validScores.length > 0,
    };
  });

  // Rank only students who have at least one valid score for this exam
  const scoredSorted = [...computed]
    .filter((item) => item.avg !== null)
    .sort((a, b) => (b.avg as number) - (a.avg as number));
  const rankMap = new Map<string, number>();
  let currentRank = 1;
  scoredSorted.forEach((item, idx) => {
    if (idx > 0 && (item.avg as number) < (scoredSorted[idx - 1].avg as number)) {
      currentRank = idx + 1;
    }
    rankMap.set(item.student.id, currentRank);
  });

  const subjectHeaders = subjects.map((s) => `${s.nama} - ${label}`);
  const headers = [
    'No. Absen',
    'Nama Murid',
    ...subjectHeaders,
    `Rata-rata ${label}`,
    ...(examType === 'sas' ? ['Jml Remedial SAS'] : []),
    'Peringkat',
  ];

  const rows = computed.map((item) => {
    const row: Record<string, string | number> = {
      'No. Absen': item.student.absen,
      'Nama Murid': item.student.nama,
    };

    subjects.forEach((subj) => {
      const val = item.scoresBySubj[subj.id];
      row[`${subj.nama} - ${label}`] = val !== null ? val : '-';
    });

    row[`Rata-rata ${label}`] = item.avg !== null ? item.avg : '-';
    if (examType === 'sas') {
      row['Jml Remedial SAS'] = item.hasAnyScore ? item.remedialCount : '-';
    }
    row['Peringkat'] = rankMap.get(item.student.id) ?? '-';

    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });

  worksheet['!cols'] = [
    { wch: 10 },
    { wch: 26 },
    ...subjectHeaders.map((h) => ({ wch: Math.max(18, h.length + 2) })),
    { wch: 14 },
    ...(examType === 'sas' ? [{ wch: 17 }] : []),
    { wch: 11 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, `Nilai ${label} Sem ${semester}`);

  XLSX.writeFile(
    workbook,
    `Nilai_${label}_${className.replace(/\s+/g, '_')}_Sem${semester}.xlsx`
  );
}

/**
 * Export Class Recap to Excel (without NISN)
 */
export function exportClassRecapToExcel(
  students: Student[],
  subjects: Subject[],
  columns: ColumnDefinition[],
  grades: StudentGrades,
  semester: Semester,
  kkm: number,
  className: string
) {
  const summaries = calculateClassSummaries(students, subjects, columns, grades, semester, kkm);

  const rows = summaries.map((item) => {
    const row: Record<string, string | number> = {
      'No. Absen': item.student.absen,
      'Nama Murid': item.student.nama,
    };

    subjects.forEach((subj) => {
      const score = item.subjectAverages[subj.id];
      row[subj.nama] = score !== undefined && score > 0 ? score : '-';
    });

    row['Rata-rata'] = item.generalAverage;
    row['Jml Remedial'] = item.remedialCount;
    row['Peringkat'] = item.rank;

    return row;
  });

  const headers = [
    'No. Absen',
    'Nama Murid',
    ...subjects.map((s) => s.nama),
    'Rata-rata',
    'Jml Remedial',
    'Peringkat',
  ];

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });

  worksheet['!cols'] = [
    { wch: 10 },
    { wch: 26 },
    ...subjects.map(() => ({ wch: 16 })),
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, `Rekap Semester ${semester}`);

  XLSX.writeFile(workbook, `Rekap_Nilai_${className.replace(/\s+/g, '_')}_Sem${semester}.xlsx`);
}

export interface ParseResult {
  newStudents: Student[];
  updatedGrades: StudentGrades;
  newColumns?: ColumnDefinition[];
  importedCount: number;
  message: string;
}

/**
 * Read and parse Excel / CSV file
 */
export async function parseExcelOrCsvFile(
  file: File,
  currentStudents: Student[],
  subjects: Subject[],
  columns: ColumnDefinition[],
  currentGrades: StudentGrades,
  targetSemester: Semester,
  targetSubjectId?: string // if imported specifically from a single subject tab
): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          throw new Error('File Excel/CSV kosong atau tidak memiliki baris data.');
        }

        // Clone current students, columns & grades
        const updatedStudents = [...currentStudents];
        const updatedColumns = [...columns];
        const updatedGrades: StudentGrades = JSON.parse(JSON.stringify(currentGrades));

        let registeredCount = 0;
        let scoreUpdatesCount = 0;
        let addedColumnsCount = 0;

        // Normalizer
        const normalize = (str: string) =>
          str.toLowerCase().replace(/[^a-z0-9]/g, '');

        const ensureExamColumn = (colId: string, label: string) => {
          if (!updatedColumns.some((c) => c.id === colId)) {
            updatedColumns.push({ id: colId, label, isExam: true });
            addedColumnsCount++;
          }
        };

        const parseScore = (raw: any): number | null => {
          if (raw === '' || raw === null || raw === undefined) return null;
          const str = String(raw).trim().replace(',', '.');
          if (!str) return null;
          const val = parseFloat(str);
          if (isNaN(val)) return null;
          return Math.max(0, Math.min(100, Math.round(val * 10) / 10));
        };

        const matchSubjectByKey = (keyNorm: string): Subject | undefined => {
          // Exact match first, then longest name/abbreviation match
          return subjects.find(
            (subj) =>
              keyNorm === normalize(subj.nama) ||
              keyNorm === normalize(subj.singkatan)
          );
        };

        const parseHeaderToSubjectAndCol = (
          rawKey: string
        ): { subject: Subject; colId: string; colLabel?: string; isExam?: boolean } | null => {
          const cleanKey = normalize(rawKey);
          if (
            cleanKey.includes('nama') ||
            cleanKey === 'murid' ||
            cleanKey === 'siswa' ||
            cleanKey.includes('absen') ||
            cleanKey === 'no' ||
            cleanKey === 'nomor'
          ) {
            return null;
          }

          // Split by common separators like "-", "(", "/", ":" e.g. "Matematika - STS" or "Matematika (SAS)"
          const parts = rawKey.split(/\s*[-–—(/:\[]\s*/).map((p) => p.replace(/[)\]]/g, '').trim()).filter(Boolean);
          if (parts.length >= 2) {
            const subjPart = normalize(parts.slice(0, -1).join(''));
            const colPart = normalize(parts[parts.length - 1]);
            const matchedSubj = matchSubjectByKey(subjPart);
            if (matchedSubj) {
              if (colPart === 'sts') {
                return { subject: matchedSubj, colId: 'sts', colLabel: 'STS', isExam: true };
              }
              if (colPart === 'sas') {
                return { subject: matchedSubj, colId: 'sas', colLabel: 'SAS', isExam: true };
              }
              const matchedCol = updatedColumns.find(
                (c) => normalize(c.label) === colPart || normalize(c.id) === colPart
              );
              if (matchedCol) {
                return { subject: matchedSubj, colId: matchedCol.id };
              }
            }
          }

          // Check trailing STS / SAS without separator e.g. "MTK STS"
          for (const suffix of ['sts', 'sas'] as const) {
            if (cleanKey.endsWith(suffix) && cleanKey.length > suffix.length) {
              const subjPart = cleanKey.slice(0, -suffix.length);
              const matchedSubj = matchSubjectByKey(subjPart);
              if (matchedSubj) {
                return {
                  subject: matchedSubj,
                  colId: suffix,
                  colLabel: suffix.toUpperCase(),
                  isExam: true,
                };
              }
            }
          }

          // Fallback: legacy single-column-per-subject header (e.g. "Matematika")
          const exactSubj = matchSubjectByKey(cleanKey);
          if (exactSubj) {
            return {
              subject: exactSubj,
              colId: updatedColumns[0]?.id || 'sumatif_1',
            };
          }

          return null;
        };

        rawJson.forEach((row, index) => {
          // Detect student name and absen
          let studentName = '';
          let studentAbsen = 0;

          for (const key of Object.keys(row)) {
            const cleanKey = normalize(key);
            if (cleanKey.includes('nama') || cleanKey === 'murid' || cleanKey === 'siswa') {
              studentName = String(row[key]).trim();
            }
            if (cleanKey.includes('absen') || cleanKey === 'no' || cleanKey === 'nomor') {
              const parsed = parseInt(String(row[key]), 10);
              if (!isNaN(parsed)) studentAbsen = parsed;
            }
          }

          if (!studentName && !studentAbsen) {
            return; // skip non-data rows
          }

          if (!studentAbsen) {
            studentAbsen = updatedStudents.length + 1;
          }
          if (!studentName) {
            studentName = `Siswa Absen ${studentAbsen}`;
          }

          // Find or create student
          let matchedStudent = updatedStudents.find(
            (s) =>
              (studentAbsen > 0 && s.absen === studentAbsen) ||
              s.nama.toLowerCase().trim() === studentName.toLowerCase().trim()
          );

          if (!matchedStudent) {
            matchedStudent = {
              id: `std-${Date.now()}-${index}`,
              absen: studentAbsen,
              nama: studentName,
            };
            updatedStudents.push(matchedStudent);
            registeredCount++;
          }

          // Ensure student exists in grades object
          if (!updatedGrades[matchedStudent.id]) {
            updatedGrades[matchedStudent.id] = { '1': {}, '2': {} };
          }
          if (!updatedGrades[matchedStudent.id][targetSemester]) {
            updatedGrades[matchedStudent.id][targetSemester] = {};
          }

          // Case A: Import from single-subject entry where columns might be "Sumatif 1", "STS", "SAS"
          if (targetSubjectId) {
            if (!updatedGrades[matchedStudent.id][targetSemester][targetSubjectId]) {
              updatedGrades[matchedStudent.id][targetSemester][targetSubjectId] = {};
            }

            updatedColumns.forEach((col) => {
              for (const key of Object.keys(row)) {
                if (normalize(key) === normalize(col.label) || normalize(key) === normalize(col.id)) {
                  const val = parseScore(row[key]);
                  if (val !== null) {
                    updatedGrades[matchedStudent!.id][targetSemester][targetSubjectId][col.id] = val;
                    scoreUpdatesCount++;
                  }
                }
              }
            });
          }

          // Case B: Import from multi-subject sheet (supports "Mapel - STS", "Mapel - SAS", and legacy "Mapel")
          for (const key of Object.keys(row)) {
            const parsedHeader = parseHeaderToSubjectAndCol(key);
            if (!parsedHeader) continue;

            const val = parseScore(row[key]);
            if (val === null) continue;

            if (parsedHeader.isExam && parsedHeader.colLabel) {
              ensureExamColumn(parsedHeader.colId, parsedHeader.colLabel);
            }

            if (!updatedGrades[matchedStudent.id][targetSemester][parsedHeader.subject.id]) {
              updatedGrades[matchedStudent.id][targetSemester][parsedHeader.subject.id] = {};
            }
            updatedGrades[matchedStudent.id][targetSemester][parsedHeader.subject.id][parsedHeader.colId] = val;
            scoreUpdatesCount++;
          }
        });

        // Re-sort students by absen number
        updatedStudents.sort((a, b) => a.absen - b.absen);

        resolve({
          newStudents: updatedStudents,
          updatedGrades,
          newColumns: addedColumnsCount > 0 ? updatedColumns : undefined,
          importedCount: scoreUpdatesCount,
          message: `Berhasil mengimpor data! ${registeredCount > 0 ? `${registeredCount} murid baru ditambahkan. ` : ''}${addedColumnsCount > 0 ? `${addedColumnsCount} kolom ujian dipulihkan. ` : ''}${scoreUpdatesCount} nilai diperbarui.`,
        });
      } catch (err: any) {
        reject(new Error(err?.message || 'Gagal memproses file Excel/CSV.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Gagal membaca berkas file.'));
    };

    reader.readAsArrayBuffer(file);
  });
}
