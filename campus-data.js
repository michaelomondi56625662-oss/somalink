function parseAssessmentResultsCsv(csvText) {
  if (typeof csvText !== 'string') throw new TypeError('The selected CSV file could not be read as text.');
  const source = csvText.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let closedQuotedField = false;
  let line = 1;
  let rowLine = 1;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (inQuotes) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
          closedQuotedField = true;
        }
      } else {
        field += character;
        if (character === '\n') line += 1;
      }
    } else if (character === '"') {
      if (field.length > 0) throw new TypeError(`Unexpected quote on CSV line ${line}.`);
      inQuotes = true;
    } else if (character === ',') {
      closedQuotedField = false;
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      closedQuotedField = false;
      row.push(field);
      rows.push({ line: rowLine, values: row });
      row = [];
      field = '';
      if (character === '\r' && source[index + 1] === '\n') index += 1;
      line += 1;
      rowLine = line;
    } else {
      if (closedQuotedField) throw new TypeError(`Unexpected character after quoted value on CSV line ${line}.`);
      field += character;
    }
  }
  if (inQuotes) throw new TypeError(`Unclosed quoted value starting on CSV line ${rowLine}.`);
  if (row.length > 0 || field.length > 0) {
    row.push(field);
    rows.push({ line: rowLine, values: row });
  }

  const nonEmptyRows = rows.filter(({ values }) => values.some((value) => value.trim() !== ''));
  if (nonEmptyRows.length < 2) {
    return { records: [], errors: ['Add at least one student row beneath the CSV header.'] };
  }
  const headerRow = nonEmptyRows[0];
  const aliases = new Map([
    ['studentnumber', 'studentId'],
    ['studentno', 'studentId'],
    ['studentid', 'studentId'],
    ['admissionnumber', 'studentId'],
    ['mark', 'mark'],
    ['score', 'mark'],
    ['outof', 'outOf'],
    ['total', 'outOf'],
    ['status', 'status'],
  ]);
  const columns = {};
  const errors = [];
  headerRow.values.forEach((value, index) => {
    const normalized = value.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
    const column = aliases.get(normalized);
    if (!column) return;
    if (columns[column] !== undefined) {
      errors.push(`CSV header has more than one ${column === 'studentId' ? 'student number' : column} column.`);
      return;
    }
    columns[column] = index;
  });
  ['studentId', 'mark', 'outOf'].forEach((column) => {
    if (columns[column] === undefined) {
      errors.push(`CSV header is missing the ${column === 'studentId' ? 'StudentNumber' : column === 'outOf' ? 'OutOf' : 'Mark'} column.`);
    }
  });
  if (errors.length > 0) return { records: [], errors };

  const records = [];
  const seenStudentIds = new Set();
  nonEmptyRows.slice(1).forEach(({ line: rowNumber, values }) => {
    if (values.length !== headerRow.values.length) {
      errors.push(`CSV line ${rowNumber} has ${values.length} columns; expected ${headerRow.values.length}.`);
      return;
    }
    const studentId = values[columns.studentId].trim().toLocaleUpperCase();
    const markValue = values[columns.mark].trim();
    const outOfValue = values[columns.outOf].trim();
    const statusValue = columns.status === undefined ? '' : values[columns.status].trim().toLocaleLowerCase();
    if (!studentId) {
      errors.push(`CSV line ${rowNumber} is missing a student number.`);
      return;
    }
    if (seenStudentIds.has(studentId)) {
      errors.push(`CSV line ${rowNumber} repeats student number ${studentId}.`);
      return;
    }
    seenStudentIds.add(studentId);

    let status = statusValue;
    if (!status) status = markValue || outOfValue ? 'received' : 'awaiting';
    if (!['received', 'awaiting', 'missed'].includes(status)) {
      errors.push(`CSV line ${rowNumber} has an invalid status. Use received, awaiting, or missed.`);
      return;
    }
    if (status !== 'received') {
      if (markValue || outOfValue) {
        errors.push(`CSV line ${rowNumber} must leave Mark and OutOf blank when status is ${status}.`);
        return;
      }
      records.push({ studentId, mark: null, outOf: null, status });
      return;
    }
    if (!markValue || !outOfValue) {
      errors.push(`CSV line ${rowNumber} needs both Mark and OutOf for a received result.`);
      return;
    }
    const mark = Number(markValue);
    const outOf = Number(outOfValue);
    if (!Number.isFinite(mark) || mark < 0 || !Number.isFinite(outOf) || outOf <= 0) {
      errors.push(`CSV line ${rowNumber} must have a non-negative mark and an OutOf value greater than zero.`);
      return;
    }
    if (mark > outOf) {
      errors.push(`CSV line ${rowNumber} has a Mark greater than OutOf.`);
      return;
    }
    records.push({ studentId, mark, outOf, status });
  });
  return { records, errors };
}

window.SomalinkCampus = {
  scheduleStorageKey: 'somalink-class-schedule-v1',
  studentFlagsStorageKey: 'somalink-student-flags-v1',
  studentProfileStorageKey: 'somalink-student-profile-v1',
  assessmentRecordsStorageKey: 'somalink-assessment-records-v1',
  unitProgressStorageKey: 'somalink-unit-progress-v1',
  venueGroups: [
    {
      category: 'blocks',
      title: 'Lecture blocks',
      subgroups: [
        { title: 'ED Block', venues: Array.from({ length: 15 }, (_, index) => `ED${index + 1}`) },
        { title: 'BS Block', venues: Array.from({ length: 20 }, (_, index) => `BS${index + 1}`) },
        { title: 'NS Block', venues: Array.from({ length: 8 }, (_, index) => `NS${index + 1}`) },
      ],
    },
    { category: 'halls', title: 'Lecture halls', subgroups: [{ venues: ['LH1', 'LH4', 'LH5'] }] },
    { category: 'theatres', title: 'Lecture theatres', subgroups: [{ venues: ['LT1', 'LT2', 'LT3'] }] },
    { category: 'rooms', title: 'Other rooms', subgroups: [{ venues: ['LR1', 'LR2', 'LR3', 'R2'] }] },
    {
      category: 'laboratories',
      title: 'Laboratories',
      subgroups: [
        { title: 'Botany', venues: ['BOT LB1', 'BOT LB3'] },
        { title: 'Chemistry', venues: ['CHEM LB1', 'CHEM LB3'] },
        { title: 'Physics', venues: ['PHY LB3'] },
        { title: 'Zoology', venues: ['ZOO LB1', 'ZOO LB2', 'ZOO LB3'] },
        { title: 'SCHS', venues: ['SCHS LB1', 'SCHS LB2', 'SCHS LB3', 'SCHS LB4'] },
        { title: 'Fisheries', venues: ['FISH LB1', 'FISH LB2'] },
        { title: 'Computer lab', venues: ['COMP LB'] },
      ],
    },
    { category: 'workshops', title: 'Forestry workshops', subgroups: [{ venues: ['FOR/WST 1', 'FOR/WST 2', 'FOR/WST 3'] }] },
    { category: 'postgrad', title: 'Postgraduate rooms', subgroups: [{ venues: ['PG ROOM', 'PG12', 'PSTG ROOM', 'PGR', 'FISH POSTGRAD'] }] },
  ],
  localDateValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  },
  formatTime(value) {
    const [hours, minutes] = value.split(':').map(Number);
    const suffix = hours >= 12 ? 'PM' : 'AM';
    return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
  },
  formatDate(value) {
    return new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' })
      .format(new Date(`${value}T12:00:00`));
  },
  normalizeGroupCode(value) {
    if (typeof value !== 'string' || !value.trim()) return 'all';
    const groupCode = value.trim().toLocaleUpperCase();
    return groupCode === 'ALL' ? 'all' : groupCode;
  },
  isValidScheduledAssessment(assessment) {
    if (!assessment || typeof assessment.date !== 'string') return false;
    const dateParts = assessment.date.split('-').map(Number);
    const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
    const hasValidInvigilators = assessment.invigilators === undefined
      ? typeof assessment.lecturer === 'string'
      : Array.isArray(assessment.invigilators)
        && assessment.invigilators.length >= 2
        && assessment.invigilators.every((name) => typeof name === 'string' && name.trim())
        && new Set(assessment.invigilators.map((name) => name.trim().toLocaleLowerCase())).size >= 2;
    return typeof assessment.id === 'string'
      && ['CAT', 'Exam'].includes(assessment.assessmentType)
      && typeof assessment.title === 'string'
      && typeof assessment.unit === 'string'
      && hasValidInvigilators
      && /^\d{4}-\d{2}-\d{2}$/.test(assessment.date)
      && date.getFullYear() === dateParts[0]
      && date.getMonth() === dateParts[1] - 1
      && date.getDate() === dateParts[2]
      && typeof assessment.startTime === 'string'
      && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(assessment.startTime)
      && typeof assessment.endTime === 'string'
      && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(assessment.endTime)
      && assessment.startTime < assessment.endTime
      && typeof assessment.course === 'string'
      && typeof assessment.year === 'string'
      && (assessment.group === undefined || typeof assessment.group === 'string')
      && ['scheduled', 'cancelled'].includes(assessment.status);
  },
  parseAssessmentResultsCsv,
};
