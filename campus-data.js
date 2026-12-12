window.SomalinkCampus = {
  scheduleStorageKey: 'somalink-class-schedule-v1',
  studentFlagsStorageKey: 'somalink-student-flags-v1',
  studentProfileStorageKey: 'somalink-student-profile-v1',
  assessmentRecordsStorageKey: 'somalink-assessment-records-v1',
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
};
