const tabButtons = document.querySelectorAll('[data-view]');
const viewPanels = document.querySelectorAll('[data-view-panel]');
const breadcrumbCurrent = document.getElementById('breadcrumb-current');
const viewNames = { home: 'Home', journey: 'Journey', lecturers: 'Lecturers', profile: 'Profile & Settings' };
const toast = document.getElementById('toast');
const campusData = window.SomalinkCampus;
const scheduleStorageKey = campusData.scheduleStorageKey;
const studentFlagsStorageKey = campusData.studentFlagsStorageKey;
const studentProfileStorageKey = campusData.studentProfileStorageKey;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function readClassSchedule() {
  try {
    const stored = window.localStorage.getItem(scheduleStorageKey);
    if (!stored) return { lessons: [], notifications: [] };
    const schedule = JSON.parse(stored);
    if (!schedule || !Array.isArray(schedule.lessons) || !Array.isArray(schedule.notifications)) {
      throw new TypeError('Saved schedule data has an unexpected format.');
    }
    return schedule;
  } catch (error) {
    console.error('Could not load the saved Somalink class schedule.', error);
    showToast('Saved class plans could not be loaded from this browser.');
    return { lessons: [], notifications: [] };
  }
}

let classSchedule = readClassSchedule();

function saveClassSchedule() {
  try {
    window.localStorage.setItem(scheduleStorageKey, JSON.stringify(classSchedule));
    return true;
  } catch (error) {
    console.error('Could not save the Somalink class schedule.', error);
    showToast('Unable to save this class plan in this browser.');
    return false;
  }
}

function activateView(name) {
  if (name !== 'profile') lockAssessmentTracker();
  tabButtons.forEach((button) => {
    const active = button.dataset.view === name;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  viewPanels.forEach((panel) => {
    const active = panel.dataset.viewPanel === name;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
  });
  breadcrumbCurrent.textContent = viewNames[name];
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

tabButtons.forEach((button) => button.addEventListener('click', () => activateView(button.dataset.view)));
document.querySelectorAll('[data-view-link]').forEach((button) => button.addEventListener('click', () => activateView(button.dataset.viewLink)));

document.getElementById('today-date').textContent = new Intl.DateTimeFormat('en', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
}).format(new Date()).toUpperCase();

document.getElementById('view-room').addEventListener('click', () => showToast('Next class: Lecture Hall 4, ground floor of the Science Complex.'));

const venueList = document.getElementById('venue-groups');
const venueDateInput = document.getElementById('venue-date');
const venueGroups = campusData.venueGroups;
const today = new Date();
venueDateInput.min = campusData.localDateValue(today);
const initialAvailabilityDate = classSchedule.availabilityDate;
venueDateInput.value = initialAvailabilityDate && initialAvailabilityDate >= campusData.localDateValue(today)
  ? initialAvailabilityDate
  : campusData.localDateValue(campusData.addDays(today, 1));

const venueCount = venueGroups.reduce((total, group) => (
  total + group.subgroups.reduce((subtotal, subgroup) => subtotal + subgroup.venues.length, 0)
), 0);
document.getElementById('venue-total').textContent = `${venueCount} venues`;

venueGroups.forEach((group) => {
  const details = document.createElement('details');
  details.className = 'venue-group';
  details.dataset.category = group.category;

  const summary = document.createElement('summary');
  const title = document.createElement('strong');
  title.textContent = group.title;
  const count = document.createElement('span');
  const groupCount = group.subgroups.reduce((total, subgroup) => total + subgroup.venues.length, 0);
  count.textContent = `${groupCount} ${groupCount === 1 ? 'venue' : 'venues'}`;
  summary.append(title, count);

  const content = document.createElement('div');
  content.className = 'venue-content';
  group.subgroups.forEach((subgroup) => {
    const subgroupElement = document.createElement('div');
    subgroupElement.className = 'venue-subgroup';
    subgroupElement.dataset.searchGroup = `${group.title} ${subgroup.title || ''}`.toLowerCase();
    if (subgroup.title) {
      const heading = document.createElement('h3');
      heading.textContent = subgroup.title;
      subgroupElement.append(heading);
    }

    const chips = document.createElement('div');
    chips.className = 'venue-cards';
    subgroup.venues.forEach((venue) => {
      const card = document.createElement('article');
      card.className = 'venue-card';
      card.dataset.venue = venue;
      card.dataset.search = `${group.title} ${subgroup.title || ''} ${venue}`.toLowerCase();

      const cardHeader = document.createElement('div');
      cardHeader.className = 'venue-card-header';
      const name = document.createElement('strong');
      name.className = 'venue-code';
      name.textContent = venue;
      const status = document.createElement('span');
      status.className = 'venue-status is-available';
      status.textContent = 'Available';
      cardHeader.append(name, status);

      const schedule = document.createElement('div');
      schedule.className = 'venue-card-schedule';
      const scheduleMessage = document.createElement('p');
      scheduleMessage.className = 'venue-free-message';
      scheduleMessage.textContent = 'No lessons scheduled.';
      schedule.append(scheduleMessage);

      card.append(cardHeader, schedule);
      chips.append(card);
    });
    subgroupElement.append(chips);
    content.append(subgroupElement);
  });

  details.append(summary, content);
  venueList.append(details);
});

function renderVenueAvailability() {
  const selectedDate = venueDateInput.value;
  let availableCount = 0;
  let bookedCount = 0;

  venueList.querySelectorAll('.venue-card').forEach((card) => {
    const lessons = classSchedule.lessons
      .filter((lesson) => lesson.status !== 'cancelled' && lesson.room === card.dataset.venue && lesson.date === selectedDate)
      .sort((first, second) => first.startTime.localeCompare(second.startTime));
    const status = card.querySelector('.venue-status');
    const schedule = card.querySelector('.venue-card-schedule');
    schedule.replaceChildren();

    if (lessons.length === 0) {
      status.className = 'venue-status is-available';
      status.textContent = 'Available';
      const message = document.createElement('p');
      message.className = 'venue-free-message';
      message.textContent = 'No lessons scheduled.';
      schedule.append(message);
      availableCount += 1;
      return;
    }

    status.className = 'venue-status is-booked';
    status.textContent = 'Booked';
    bookedCount += 1;
    lessons.forEach((lesson) => {
      const item = document.createElement('div');
      item.className = 'venue-booking';
      const unit = document.createElement('strong');
      unit.textContent = lesson.unit;
      const topic = document.createElement('span');
      topic.textContent = lesson.topic;
      const time = document.createElement('small');
      time.textContent = `${campusData.formatTime(lesson.startTime)}–${campusData.formatTime(lesson.endTime)} · ${lesson.lecturer}`;
      item.append(unit, topic, time);
      schedule.append(item);
    });
  });

  document.getElementById('venue-status-total').textContent = `${availableCount} available · ${bookedCount} booked`;
}

function filterVenues() {
  const query = document.getElementById('venue-search').value.trim().toLowerCase();
  const category = document.getElementById('venue-filter').value;
  let visibleCount = 0;

  venueList.querySelectorAll('.venue-group').forEach((group) => {
    const categoryMatches = category === 'all' || group.dataset.category === category;
    let groupMatches = false;
    group.querySelectorAll('.venue-subgroup').forEach((subgroup) => {
      let subgroupMatches = false;
      subgroup.querySelectorAll('.venue-card').forEach((card) => {
        const matches = !query || card.dataset.search.includes(query);
        card.hidden = !matches;
        if (matches) {
          subgroupMatches = true;
          groupMatches = true;
          if (categoryMatches) visibleCount += 1;
        }
      });
      subgroup.hidden = !subgroupMatches;
    });
    group.hidden = !categoryMatches || !groupMatches;
    if (query && categoryMatches && groupMatches) group.open = true;
  });

  document.getElementById('venue-empty').hidden = visibleCount > 0;
}

renderVenueAvailability();
document.getElementById('venue-search').addEventListener('input', filterVenues);
document.getElementById('venue-filter').addEventListener('change', filterVenues);
venueDateInput.addEventListener('change', () => {
  classSchedule.availabilityDate = venueDateInput.value;
  saveClassSchedule();
  renderVenueAvailability();
});

const notificationButton = document.getElementById('notification-button');
const notificationPopover = document.getElementById('notification-popover');
const notificationList = document.getElementById('notification-list');
const notificationIndicator = document.getElementById('notification-indicator');
const studentIdInput = document.getElementById('student-id');
const studentFullNameInput = document.getElementById('student-full-name');
const studentEmailInput = document.getElementById('student-email');
const studentAlternateEmailInput = document.getElementById('student-alternate-email');
const studentPictureInput = document.getElementById('student-picture');
const profileFormError = document.getElementById('profile-form-error');
const profilePicturePreview = document.getElementById('profile-picture-preview');
const courseSelect = document.getElementById('course-select');
const yearSelect = document.getElementById('year-select');
const campusSelect = document.getElementById('campus-select');
const semesterSelect = document.getElementById('semester-select');
const studentFlagList = document.getElementById('student-flag-list');
const studentFlagCount = document.getElementById('student-flag-count');
const studentFlagHint = document.getElementById('student-flag-hint');
const studentFlagsError = document.getElementById('student-flags-error');
let studentProfile = {};
let profilePictureData = '';

function parseStudentProfile(value) {
  if (!value) return {};
  if (!value.trim().startsWith('{')) return { studentId: value };
  const profile = JSON.parse(value);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new TypeError('Saved student profile has an unexpected format.');
  }
  return profile;
}

function studentInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase() || 'S';
}

function setStudentAvatar(element, profile) {
  element.replaceChildren();
  const picture = profile.profilePicture;
  if (typeof picture === 'string' && /^data:image\/(?:jpeg|png|webp);base64,/.test(picture)) {
    const image = document.createElement('img');
    image.src = picture;
    image.alt = `${profile.fullName || 'Student'} profile photo`;
    element.append(image);
  } else {
    element.textContent = studentInitials(profile.fullName || '');
  }
}

function applyStudentProfile(profile) {
  studentProfile = profile;
  studentIdInput.value = profile.studentId || '';
  studentFullNameInput.value = profile.fullName || '';
  studentEmailInput.value = profile.universityEmail || '';
  studentAlternateEmailInput.value = profile.alternateEmail || '';
  if (Array.from(courseSelect.options).some((option) => option.value === profile.course)) courseSelect.value = profile.course;
  if (Array.from(yearSelect.options).some((option) => option.value === String(profile.year))) yearSelect.value = String(profile.year);
  if (Array.from(campusSelect.options).some((option) => option.value === profile.campus)) campusSelect.value = profile.campus;
  if (Array.from(semesterSelect.options).some((option) => option.value === profile.semester)) semesterSelect.value = profile.semester;
  profilePictureData = typeof profile.profilePicture === 'string'
    && /^data:image\/(?:jpeg|png|webp);base64,/.test(profile.profilePicture)
    ? profile.profilePicture
    : '';
  studentPictureInput.required = !profilePictureData;
  renderStudentProfile();
}

function renderStudentProfile() {
  const fullName = studentFullNameInput.value.trim();
  const profile = { ...studentProfile, fullName, profilePicture: profilePictureData };
  document.getElementById('sidebar-student-name').textContent = fullName || 'Complete profile';
  document.getElementById('sidebar-student-course').textContent = courseSelect.value;
  document.getElementById('profile-display-name').textContent = fullName || 'Your student profile';
  document.getElementById('profile-display-meta').textContent = fullName && studentEmailInput.value
    ? `${courseSelect.value} · Year ${yearSelect.value} · ${studentEmailInput.value}`
    : 'Complete your details so lecturers can identify you.';
  document.getElementById('greeting-title').textContent = `Good morning, ${fullName ? fullName.split(/\s+/)[0] : 'student'}.`;
  setStudentAvatar(document.getElementById('sidebar-student-avatar'), profile);
  setStudentAvatar(document.getElementById('topbar-student-avatar'), profile);
  setStudentAvatar(document.getElementById('profile-student-avatar'), profile);
  if (profilePictureData) setStudentAvatar(profilePicturePreview, profile);
  else profilePicturePreview.textContent = studentInitials(fullName);
}

function readProfilePicture(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result !== 'string') {
        reject(new TypeError('The selected profile photo could not be read.'));
        return;
      }
      resolve(reader.result);
    });
    reader.addEventListener('error', () => reject(reader.error || new Error('The selected profile photo could not be read.')));
    reader.readAsDataURL(file);
  });
}

try {
  applyStudentProfile(parseStudentProfile(window.localStorage.getItem(studentProfileStorageKey)));
} catch (error) {
  console.error('Could not load the saved student profile.', error);
  profileFormError.textContent = 'Saved profile details could not be loaded from this browser.';
  profileFormError.hidden = false;
  showToast('Student profile could not be loaded from this browser.');
}

function notificationMatchesProfile(notification) {
  const course = document.getElementById('course-select').value;
  const year = document.getElementById('year-select').value;
  return (notification.course === 'all' || notification.course === course)
    && (notification.year === 'all' || notification.year === year);
}

function renderNotifications() {
  const notifications = classSchedule.notifications
    .filter(notificationMatchesProfile)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  notificationIndicator.hidden = unreadCount === 0;
  notificationButton.setAttribute('aria-label', unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications');
  document.getElementById('notification-count').textContent = unreadCount ? `${unreadCount} new` : '';
  notificationList.replaceChildren();

  if (notifications.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'notification-empty';
    empty.textContent = 'No lesson alerts for this course and year yet.';
    notificationList.append(empty);
    return;
  }

  notifications.forEach((notification) => {
    const item = document.createElement('article');
    item.className = `notification-item${notification.read ? '' : ' is-unread'}`;
    const title = document.createElement('strong');
    title.textContent = `${notification.type === 'cancelled' ? 'Class cancelled' : 'Class scheduled'} · ${notification.unit}`;
    const topic = document.createElement('p');
    topic.textContent = notification.type === 'cancelled'
      ? `${notification.topic} has been cancelled.`
      : notification.topic;
    const details = document.createElement('small');
    details.textContent = `${campusData.formatDate(notification.date)} · ${notification.room} · ${campusData.formatTime(notification.startTime)}–${campusData.formatTime(notification.endTime)}`;
    const lecturer = document.createElement('small');
    lecturer.textContent = notification.lecturer;
    item.append(title, topic, details, lecturer);
    notificationList.append(item);
  });
}

function readStudentFlags() {
  const stored = window.localStorage.getItem(studentFlagsStorageKey);
  if (!stored) return [];
  const flags = JSON.parse(stored);
  const validFlag = (flag) => flag
    && typeof flag.id === 'string'
    && typeof flag.studentId === 'string'
    && typeof flag.reason === 'string'
    && typeof flag.details === 'string'
    && typeof flag.lecturer === 'string'
    && typeof flag.course === 'string'
    && typeof flag.year === 'string'
    && typeof flag.unit === 'string'
    && typeof flag.createdAt === 'string'
    && !Number.isNaN(Date.parse(flag.createdAt))
    && typeof flag.read === 'boolean';
  if (!Array.isArray(flags) || !flags.every(validFlag)) {
    throw new TypeError('Saved student follow-ups have an unexpected format.');
  }
  return flags;
}

function renderStudentFlags() {
  studentFlagsError.hidden = true;
  studentFlagList.replaceChildren();
  const studentId = studentIdInput.value.trim().toLocaleUpperCase();
  studentFlagHint.hidden = Boolean(studentId);
  if (!studentId) {
    studentFlagCount.textContent = '0 alerts';
    return;
  }

  let matches;
  try {
    matches = readStudentFlags()
      .filter((flag) => flag.studentId.trim().toLocaleUpperCase() === studentId)
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  } catch (error) {
    console.error('Could not load student follow-ups.', error);
    studentFlagsError.hidden = false;
    studentFlagCount.textContent = 'Unavailable';
    return;
  }

  const unreadCount = matches.filter((flag) => !flag.read).length;
  studentFlagCount.textContent = `${unreadCount} new · ${matches.length} total`;
  if (matches.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No lecturer follow-ups for this student number.';
    studentFlagList.append(empty);
    return;
  }

  matches.forEach((flag) => {
    const item = document.createElement('article');
    item.className = `assessment-record student-flag-record${flag.read ? '' : ' is-unread'}`;
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    title.textContent = `${flag.reason}${flag.unit ? ` · ${flag.unit}` : ''}`;
    const status = document.createElement('span');
    status.className = 'assessment-record-status';
    status.textContent = flag.read ? 'Reviewed' : 'New';
    const details = document.createElement('span');
    details.className = 'student-flag-message';
    details.textContent = flag.details;
    const meta = document.createElement('small');
    meta.textContent = `${flag.lecturer} · ${flag.course}, Year ${flag.year} · ${new Date(flag.createdAt).toLocaleString()}`;
    copy.append(title, status, details, meta);
    item.append(copy);
    if (!flag.read) {
      const acknowledge = document.createElement('button');
      acknowledge.className = 'assessment-delete';
      acknowledge.type = 'button';
      acknowledge.dataset.acknowledgeFlag = flag.id;
      acknowledge.textContent = 'Mark reviewed';
      item.append(acknowledge);
    }
    studentFlagList.append(item);
  });
}

studentFlagList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-acknowledge-flag]');
  if (!button) return;
  try {
    const flags = readStudentFlags();
    const flag = flags.find((item) => item.id === button.dataset.acknowledgeFlag);
    if (!flag || flag.read) return;
    flag.read = true;
    window.localStorage.setItem(studentFlagsStorageKey, JSON.stringify(flags));
    renderStudentFlags();
  } catch (error) {
    console.error('Could not mark the student follow-up as reviewed.', error);
    showToast('Unable to update this follow-up in this browser.');
  }
});

renderNotifications();
renderStudentFlags();
notificationButton.addEventListener('click', () => {
  const opening = notificationPopover.hidden;
  notificationPopover.hidden = !opening;
  notificationButton.setAttribute('aria-expanded', String(opening));
  if (opening) {
    classSchedule.notifications.forEach((notification) => {
      if (notificationMatchesProfile(notification)) notification.read = true;
    });
    saveClassSchedule();
    renderNotifications();
  }
});

document.addEventListener('click', (event) => {
  if (notificationPopover.hidden || notificationPopover.contains(event.target) || notificationButton.contains(event.target)) return;
  notificationPopover.hidden = true;
  notificationButton.setAttribute('aria-expanded', 'false');
});

window.addEventListener('storage', (event) => {
  if (event.key !== scheduleStorageKey) return;
  classSchedule = readClassSchedule();
  const savedDate = classSchedule.availabilityDate;
  if (savedDate && savedDate >= campusData.localDateValue(new Date())) venueDateInput.value = savedDate;
  renderVenueAvailability();
  filterVenues();
  renderNotifications();
});

window.addEventListener('storage', (event) => {
  if (event.key === studentFlagsStorageKey) renderStudentFlags();
  if (event.key === studentProfileStorageKey) {
    try {
      studentPictureInput.value = '';
      applyStudentProfile(parseStudentProfile(event.newValue));
    } catch (error) {
      console.error('Could not reload the saved student profile.', error);
      profileFormError.textContent = 'Updated profile details could not be loaded from this browser.';
      profileFormError.hidden = false;
      showToast('Updated student profile could not be loaded.');
    }
    renderStudentFlags();
  }
});

document.getElementById('unit-filter').addEventListener('change', (event) => {
  document.querySelectorAll('.unit-card').forEach((card) => {
    card.hidden = event.target.value !== 'all' && card.dataset.category !== event.target.value;
  });
});

document.querySelectorAll('[data-remind]').forEach((button) => {
  button.addEventListener('click', () => {
    const enabled = button.classList.toggle('is-set');
    button.textContent = enabled ? 'Reminder set' : 'Remind me';
    showToast(enabled ? 'Smart reminder enabled.' : 'Smart reminder removed.');
  });
});

document.getElementById('reminder-button').addEventListener('click', () => showToast('Choose a deadline below and tap “Remind me”.'));

const slotDialog = document.getElementById('slot-dialog');
const slotDate = document.getElementById('slot-date');
slotDate.min = new Date().toISOString().split('T')[0];
document.querySelectorAll('[data-book-slot]').forEach((button) => {
  button.addEventListener('click', () => {
    document.getElementById('slot-title').textContent = `Book 10 minutes with ${button.dataset.bookSlot}`;
    slotDialog.showModal();
  });
});

document.getElementById('slot-form').addEventListener('submit', (event) => {
  event.preventDefault();
  slotDialog.close();
  showToast('Consultation slot request sent for lecturer review.');
});

const questionDialog = document.getElementById('question-dialog');
document.getElementById('ask-question').addEventListener('click', () => questionDialog.showModal());
document.getElementById('new-question-link').addEventListener('click', () => questionDialog.showModal());

document.getElementById('question-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = document.getElementById('question-text').value.trim();
  if (!text) return;
  const unit = document.getElementById('question-unit').value.split(' · ')[0];
  const topic = document.getElementById('question-topic').value.toUpperCase();
  const card = document.createElement('article');
  card.className = 'qa-card';
  card.innerHTML = `<div class="qa-tags"><span></span><span></span></div><h3></h3><p>Your question is waiting for an answer from the lecturer.</p><div class="qa-meta"><span class="avatar avatar-tiny"></span><strong></strong><time>Just now</time></div>`;
  card.querySelector('.qa-tags span:first-child').textContent = unit;
  card.querySelector('.qa-tags span:last-child').textContent = topic;
  card.querySelector('h3').textContent = text;
  card.querySelector('.qa-meta .avatar').textContent = studentInitials(studentProfile.fullName || '');
  card.querySelector('.qa-meta strong').textContent = studentProfile.fullName || 'Student';
  document.getElementById('qa-list').prepend(card);
  document.getElementById('question-form').reset();
  questionDialog.close();
  showToast('Your unit question was posted.');
});

studentPictureInput.addEventListener('change', () => {
  const file = studentPictureInput.files[0];
  if (!file) return;
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supportedTypes.includes(file.type) || file.size > 1024 * 1024) {
    studentPictureInput.setCustomValidity('Choose a JPG, PNG, or WebP photo no larger than 1 MB.');
    studentPictureInput.reportValidity();
    studentPictureInput.value = '';
    studentPictureInput.setCustomValidity('');
    if (profilePictureData) setStudentAvatar(profilePicturePreview, studentProfile);
    else profilePicturePreview.textContent = studentInitials(studentFullNameInput.value);
    return;
  }
  const image = document.createElement('img');
  image.alt = `${studentFullNameInput.value.trim() || 'Student'} profile photo preview`;
  image.src = URL.createObjectURL(file);
  image.addEventListener('load', () => URL.revokeObjectURL(image.src), { once: true });
  profilePicturePreview.replaceChildren(image);
});

[studentFullNameInput, studentEmailInput, studentAlternateEmailInput].forEach((input) => {
  input.addEventListener('input', renderStudentProfile);
});
[courseSelect, yearSelect].forEach((select) => select.addEventListener('change', renderStudentProfile));

document.getElementById('profile-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  profileFormError.hidden = true;
  if (!studentFullNameInput.value.trim() || !studentIdInput.value.trim() || !studentEmailInput.value.trim()) {
    profileFormError.textContent = 'Enter your full name, student number, and university email before saving.';
    profileFormError.hidden = false;
    return;
  }
  let savedPicture = profilePictureData;
  const selectedPicture = studentPictureInput.files[0];
  if (selectedPicture) {
    try {
      savedPicture = await readProfilePicture(selectedPicture);
    } catch (error) {
      console.error('Could not read the student profile photo.', error);
      profileFormError.textContent = 'The selected profile photo could not be read. Choose another image and try again.';
      profileFormError.hidden = false;
      return;
    }
  }
  if (!savedPicture) {
    profileFormError.textContent = 'Choose a profile photo before saving your student profile.';
    profileFormError.hidden = false;
    studentPictureInput.reportValidity();
    return;
  }
  const profile = {
    studentId: studentIdInput.value.trim(),
    fullName: studentFullNameInput.value.trim(),
    universityEmail: studentEmailInput.value.trim(),
    alternateEmail: studentAlternateEmailInput.value.trim(),
    course: courseSelect.value,
    year: yearSelect.value,
    campus: campusSelect.value,
    semester: semesterSelect.value,
    profilePicture: savedPicture,
  };
  try {
    window.localStorage.setItem(studentProfileStorageKey, JSON.stringify(profile));
  } catch (error) {
    console.error('Could not save the student profile.', error);
    profileFormError.textContent = 'Unable to save your profile in this browser. Try a smaller photo or free some browser storage.';
    profileFormError.hidden = false;
    showToast('Unable to save your student profile in this browser.');
    return;
  }
  profilePictureData = savedPicture;
  studentPictureInput.required = false;
  applyStudentProfile(profile);
  renderNotifications();
  renderStudentFlags();
  showToast('Student profile saved. Lecturers can identify you by student number.');
});

document.getElementById('notification-preferences-form').addEventListener('submit', (event) => {
  event.preventDefault();
  showToast('Notification preferences saved.');
});

const assessmentStorageKey = 'somalink-assessment-vault-v1';
const settingsTabs = document.querySelectorAll('[data-settings-target]');
const settingsPanels = document.querySelectorAll('[data-settings-panel]');
const pinSetup = document.getElementById('pin-setup');
const pinUnlock = document.getElementById('pin-unlock');
const assessmentTracker = document.getElementById('assessment-tracker');
const pinSetupForm = document.getElementById('pin-setup-form');
const pinSetupError = document.getElementById('pin-setup-error');
const currentPinField = document.getElementById('current-pin-field');
const currentPinInput = document.getElementById('current-pin');
const newPinInput = document.getElementById('new-pin');
const confirmPinInput = document.getElementById('confirm-pin');
const pinUnlockForm = document.getElementById('pin-unlock-form');
const unlockPinInput = document.getElementById('unlock-pin');
const pinUnlockError = document.getElementById('pin-unlock-error');
const assessmentForm = document.getElementById('assessment-form');
const assessmentStatus = document.getElementById('assessment-status');
const assessmentMarkFields = document.getElementById('assessment-mark-fields');
const assessmentMarkInput = document.getElementById('assessment-mark');
const assessmentOutOfInput = document.getElementById('assessment-out-of');
const assessmentList = document.getElementById('assessment-list');
const assessmentCount = document.getElementById('assessment-count');
const assessmentStorageError = document.getElementById('assessment-storage-error');
let changingAssessmentPin = false;
let assessmentVault;
let assessmentVaultHasError = false;

function readAssessmentVault() {
  const stored = window.localStorage.getItem(assessmentStorageKey);
  if (!stored) return { version: 1, salt: '', pinHash: '', assessments: [] };
  const data = JSON.parse(stored);
  const validRecord = (record) => record
    && typeof record.id === 'string'
    && typeof record.unit === 'string'
    && typeof record.assessmentType === 'string'
    && typeof record.title === 'string'
    && ['awaiting', 'received', 'missed'].includes(record.status)
    && typeof record.createdAt === 'string'
    && (record.mark === null || Number.isFinite(record.mark))
    && (record.outOf === null || Number.isFinite(record.outOf));
  if (!data || data.version !== 1 || typeof data.salt !== 'string' || typeof data.pinHash !== 'string'
    || !Array.isArray(data.assessments) || !data.assessments.every(validRecord)
    || Boolean(data.salt) !== Boolean(data.pinHash)) {
    throw new TypeError('Saved assessment data has an unexpected format.');
  }
  return data;
}

try {
  assessmentVault = readAssessmentVault();
} catch (error) {
  assessmentVaultHasError = true;
  console.error('Could not load Somalink assessment records.', error);
  assessmentStorageError.hidden = false;
}

function saveAssessmentVault() {
  try {
    window.localStorage.setItem(assessmentStorageKey, JSON.stringify(assessmentVault));
    return true;
  } catch (error) {
    console.error('Could not save Somalink assessment records.', error);
    showToast('Unable to save assessment records in this browser.');
    return false;
  }
}

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(value) {
  return new Uint8Array(value.match(/.{2}/g).map((byte) => parseInt(byte, 16)));
}

async function hashAssessmentPin(pin, salt) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('Secure browser cryptography is unavailable.');
  }
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const result = await window.crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: fromHex(salt),
    iterations: 120000,
    hash: 'SHA-256'
  }, keyMaterial, 256);
  return toHex(new Uint8Array(result));
}

async function matchesAssessmentPin(pin) {
  return await hashAssessmentPin(pin, assessmentVault.salt) === assessmentVault.pinHash;
}

function hasAssessmentPin() {
  return Boolean(assessmentVault && assessmentVault.pinHash);
}

function showPinEntry() {
  const hasSavedPin = hasAssessmentPin();
  pinSetup.hidden = assessmentVaultHasError || hasSavedPin;
  pinUnlock.hidden = assessmentVaultHasError || !hasSavedPin;
  assessmentTracker.hidden = true;
  if (assessmentVaultHasError) return;
  changingAssessmentPin = false;
  currentPinField.hidden = true;
  currentPinInput.required = false;
  pinSetup.querySelector('h3').textContent = 'Create your 4-digit PIN';
  pinSetupError.hidden = true;
  pinUnlockError.hidden = true;
}

function lockAssessmentTracker() {
  if (!assessmentTracker) return;
  assessmentTracker.hidden = true;
  assessmentList.replaceChildren();
  assessmentCount.textContent = 'Locked';
  pinSetupForm.reset();
  pinUnlockForm.reset();
  showPinEntry();
}

function activateSettings(target) {
  if (target !== 'privacy') lockAssessmentTracker();
  settingsTabs.forEach((button) => {
    const active = button.dataset.settingsTarget === target;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });
  settingsPanels.forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== target;
  });
  if (target === 'privacy') showPinEntry();
}

settingsTabs.forEach((button) => {
  button.addEventListener('click', () => {
    activateSettings(button.dataset.settingsTarget);
  });
  button.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(settingsTabs);
    const currentIndex = tabs.indexOf(button);
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (currentIndex + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[nextIndex].focus();
    activateSettings(tabs[nextIndex].dataset.settingsTarget);
  });
});

pinSetupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  pinSetupError.hidden = true;
  const newPin = newPinInput.value;
  if (!/^\d{4}$/.test(newPin)) {
    pinSetupError.textContent = 'Enter exactly four digits.';
    pinSetupError.hidden = false;
    return;
  }
  if (newPin !== confirmPinInput.value) {
    pinSetupError.textContent = 'The PINs do not match.';
    pinSetupError.hidden = false;
    confirmPinInput.focus();
    return;
  }

  try {
    if (changingAssessmentPin && !await matchesAssessmentPin(currentPinInput.value)) {
      pinSetupError.textContent = 'Your current PIN is incorrect.';
      pinSetupError.hidden = false;
      currentPinInput.focus();
      return;
    }
    const randomSalt = new Uint8Array(16);
    window.crypto.getRandomValues(randomSalt);
    const salt = toHex(randomSalt);
    const pinHash = await hashAssessmentPin(newPin, salt);
    const previousVault = assessmentVault;
    assessmentVault = {
      version: 1,
      salt,
      pinHash,
      assessments: assessmentVault.assessments
    };
    if (!saveAssessmentVault()) {
      assessmentVault = previousVault;
      return;
    }
    changingAssessmentPin = false;
    pinSetup.hidden = true;
    pinUnlock.hidden = true;
    assessmentTracker.hidden = false;
    pinSetupForm.reset();
    renderAssessmentRecords();
    showToast('Assessment PIN saved.');
  } catch (error) {
    console.error('Could not set the assessment PIN.', error);
    pinSetupError.textContent = 'Secure PIN setup failed. Use Somalink on localhost or HTTPS and try again.';
    pinSetupError.hidden = false;
  }
});

pinUnlockForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  pinUnlockError.hidden = true;
  try {
    if (!await matchesAssessmentPin(unlockPinInput.value)) {
      pinUnlockError.textContent = 'That PIN is incorrect. Try again.';
      pinUnlockError.hidden = false;
      unlockPinInput.value = '';
      unlockPinInput.focus();
      return;
    }
    pinUnlock.hidden = true;
    assessmentTracker.hidden = false;
    pinUnlockForm.reset();
    renderAssessmentRecords();
  } catch (error) {
    console.error('Could not verify the assessment PIN.', error);
    pinUnlockError.textContent = 'PIN verification failed. Reload the page and try again.';
    pinUnlockError.hidden = false;
  }
});

document.getElementById('change-assessment-pin').addEventListener('click', () => {
  changingAssessmentPin = true;
  assessmentTracker.hidden = true;
  pinSetup.hidden = false;
  pinUnlock.hidden = true;
  currentPinField.hidden = false;
  currentPinInput.required = true;
  pinSetup.querySelector('h3').textContent = 'Change your 4-digit PIN';
  pinSetupError.hidden = true;
  pinSetupForm.reset();
  currentPinInput.focus();
});

document.getElementById('lock-assessment-tracker').addEventListener('click', lockAssessmentTracker);

function updateMarkFields() {
  const markRequired = assessmentStatus.value === 'received';
  assessmentMarkFields.hidden = !markRequired;
  assessmentMarkInput.disabled = !markRequired;
  assessmentOutOfInput.disabled = !markRequired;
  assessmentMarkInput.required = markRequired;
  assessmentOutOfInput.required = markRequired;
}

assessmentStatus.addEventListener('change', updateMarkFields);
updateMarkFields();

function renderAssessmentRecords() {
  const records = [...assessmentVault.assessments].sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  assessmentCount.textContent = `${records.length} ${records.length === 1 ? 'record' : 'records'}`;
  assessmentList.replaceChildren();
  if (records.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No CAT or exam records yet. Add one above to keep track of marks and follow-ups.';
    assessmentList.append(empty);
    return;
  }

  const statusLabels = {
    received: 'Mark received',
    awaiting: 'Waiting for mark',
    missed: 'Did not sit'
  };
  records.forEach((record) => {
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    title.textContent = `${record.unit} · ${record.assessmentType}: ${record.title}`;
    const status = document.createElement('span');
    status.className = `assessment-record-status${record.status === 'received' ? ' is-received' : record.status === 'missed' ? ' is-missed' : ''}`;
    status.textContent = statusLabels[record.status];
    copy.append(title, status);
    if (record.status === 'received') {
      const mark = document.createElement('small');
      mark.textContent = `Mark: ${record.mark} / ${record.outOf}`;
      copy.append(mark);
    }
    const remove = document.createElement('button');
    remove.className = 'assessment-delete';
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${record.unit} ${record.assessmentType} record`);
    remove.addEventListener('click', () => {
      const previousAssessments = assessmentVault.assessments;
      assessmentVault.assessments = assessmentVault.assessments.filter((entry) => entry.id !== record.id);
      if (!saveAssessmentVault()) {
        assessmentVault.assessments = previousAssessments;
        return;
      }
      renderAssessmentRecords();
    });
    item.append(copy, remove);
    assessmentList.append(item);
  });
}

assessmentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const status = assessmentStatus.value;
  const mark = status === 'received' ? Number(assessmentMarkInput.value) : null;
  const outOf = status === 'received' ? Number(assessmentOutOfInput.value) : null;
  if (status === 'received' && (!Number.isFinite(mark) || !Number.isFinite(outOf) || outOf <= 0 || mark < 0 || mark > outOf)) {
    assessmentMarkInput.setCustomValidity(mark > outOf ? 'Mark cannot be greater than the total.' : '');
    assessmentOutOfInput.setCustomValidity(outOf <= 0 ? 'Enter a total greater than zero.' : '');
    assessmentForm.reportValidity();
    assessmentMarkInput.setCustomValidity('');
    assessmentOutOfInput.setCustomValidity('');
    return;
  }
  assessmentVault.assessments.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    unit: document.getElementById('assessment-unit').value.trim(),
    assessmentType: document.getElementById('assessment-type').value,
    title: document.getElementById('assessment-title').value.trim(),
    status,
    mark,
    outOf,
    createdAt: new Date().toISOString()
  });
  if (!saveAssessmentVault()) {
    assessmentVault.assessments.pop();
    return;
  }
  assessmentForm.reset();
  updateMarkFields();
  renderAssessmentRecords();
  showToast('Assessment record saved.');
});

showPinEntry();
