import * as XLSX from 'xlsx';
import { Student, Subject, ColumnDefinition, StudentGrades, Semester } from '../types';
import { calculateSubjectFinalScore, calculateClassSummaries } from './calculations';

/**
 * Generate and download template Excel for all subjects
 */
export function downloadExcelTemplate(students: Student[], subjects: Subject[]) {
  // Header row
  const headers = ['No. Absen', 'Nama Murid', ...subjects.map((s) => s.nama)];

  // Rows with student names or placeholder rows if empty
  const rows =
    students.length > 0
      ? students.map((std) => {
          const rowData: Record<string, string | number> = {
            'No. Absen': std.absen,
            'Nama Murid': std.nama,
          };
          subjects.forEach((subj) => {
            rowData[subj.nama] = '';
          });
          return rowData;
        })
      : [
          // Sample placeholder row if no students yet
          {
            'No. Absen': 1,
            'Nama Murid': 'Contoh Siswa 1',
            ...Object.fromEntries(subjects.map((s) => [s.nama, 85])),
          },
          {
            'No. Absen': 2,
            'Nama Murid': 'Contoh Siswa 2',
            ...Object.fromEntries(subjects.map((s) => [s.nama, 78])),
          },
        ];

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });

  // Column width styling
  const colWidths = [
    { wch: 10 }, // No. Absen
    { wch: 25 }, // Nama Murid
    ...subjects.map(() => ({ wch: 18 })),
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Format Nilai Kelas 5');

  XLSX.writeFile(workbook, `Format_Nilai_Kelas5_${new Date().toISOString().slice(0, 10)}.xlsx`);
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

        // Clone current students & grades
        let updatedStudents = [...currentStudents];
        const updatedGrades: StudentGrades = JSON.parse(JSON.stringify(currentGrades));

        let registeredCount = 0;
        let scoreUpdatesCount = 0;

        // Subject name normalizer
        const normalize = (str: string) =>
          str.toLowerCase().replace(/[^a-z0-9]/g, '');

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
            // Auto register new student!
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

            columns.forEach((col) => {
              for (const key of Object.keys(row)) {
                if (normalize(key) === normalize(col.label) || normalize(key) === normalize(col.id)) {
                  const val = parseFloat(row[key]);
                  if (!isNaN(val)) {
                    updatedGrades[matchedStudent.id][targetSemester][targetSubjectId][col.id] = val;
                    scoreUpdatesCount++;
                  }
                }
              }
            });
          }

          // Case B: Import from multi-subject sheet where columns match subject names
          subjects.forEach((subj) => {
            for (const key of Object.keys(row)) {
              const cleanCol = normalize(key);
              if (
                cleanCol === normalize(subj.nama) ||
                cleanCol === normalize(subj.singkatan) ||
                cleanCol.includes(normalize(subj.singkatan))
              ) {
                const val = parseFloat(row[key]);
                if (!isNaN(val)) {
                  if (!updatedGrades[matchedStudent!.id][targetSemester][subj.id]) {
                    updatedGrades[matchedStudent!.id][targetSemester][subj.id] = {};
                  }
                  // Assign to standard columns or first available column if single score provided
                  const firstColId = columns[0]?.id || 'sumatif_1';
                  updatedGrades[matchedStudent!.id][targetSemester][subj.id][firstColId] = val;
                  scoreUpdatesCount++;
                }
              }
            }
          });
        });

        // Re-sort students by absen number
        updatedStudents.sort((a, b) => a.absen - b.absen);

        resolve({
          newStudents: updatedStudents,
          updatedGrades,
          importedCount: scoreUpdatesCount,
          message: `Berhasil mengimpor data! ${registeredCount > 0 ? `${registeredCount} murid baru ditambahkan. ` : ''}${scoreUpdatesCount} nilai diperbarui.`,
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
