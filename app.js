const tabButtons = document.querySelectorAll('[data-view]');
const viewPanels = document.querySelectorAll('[data-view-panel]');
const breadcrumbCurrent = document.getElementById('breadcrumb-current');
const viewNames = { home: 'Home', journey: 'Journey', lecturers: 'Lecturers', profile: 'Profile & Settings' };
const toast = document.getElementById('toast');
const campusData = window.SomalinkCampus;
const scheduleStorageKey = campusData.scheduleStorageKey;
const studentFlagsStorageKey = campusData.studentFlagsStorageKey;
const studentProfileStorageKey = campusData.studentProfileStorageKey;
const assessmentRecordsStorageKey = campusData.assessmentRecordsStorageKey;
const unitProgressStorageKey = campusData.unitProgressStorageKey;
const studentNotificationPreferencesStorageKey = 'somalink-student-notification-preferences-v1';
let toastTimer;
let nextHomeLesson = null;
let liveAlertsAuthUnsubscribe = null;
let liveAlertsUnsubscribe = null;
let unitQuestionsAuthUnsubscribe = null;
let unitQuestionsUnsubscribe = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function startLiveAlerts() {
  if (!window.SomalinkFirebase || liveAlertsAuthUnsubscribe) return;
  const firebase = window.SomalinkFirebase;
  const fs = firebase.firestore;
  const alertContainer = document.getElementById('student-live-alerts');
  liveAlertsAuthUnsubscribe = firebase.authApi.onAuthStateChanged(firebase.auth, (user) => {
    if (liveAlertsUnsubscribe) {
      liveAlertsUnsubscribe();
      liveAlertsUnsubscribe = null;
    }
    if (!user) {
      alertContainer.hidden = true;
      return;
    }
    const alertsQuery = fs.query(
      fs.collection(firebase.db, 'alerts'),
      fs.orderBy('createdAt', 'desc'),
      fs.limit(10),
    );
    liveAlertsUnsubscribe = fs.onSnapshot(alertsQuery, (snapshot) => {
      alertContainer.replaceChildren();
      snapshot.forEach((alertDoc) => {
        const alert = alertDoc.data();
        const item = document.createElement('article');
        item.className = `student-alert${alert.urgent ? ' is-urgent' : ''}`;
        const label = document.createElement('strong');
        label.textContent = alert.urgent ? `URGENT · ${alert.unitCode || 'UNIT'}` : alert.unitCode || 'UNIT';
        const message = document.createElement('span');
        message.textContent = typeof alert.message === 'string' ? alert.message : '';
        item.append(label, message);
        alertContainer.append(item);
      });
      alertContainer.hidden = snapshot.empty;
    }, (error) => {
      console.warn('Could not listen for live SomaLink alerts.', error);
    });
  });
}

window.addEventListener('somalink-firebase-ready', startLiveAlerts);
if (window.SomalinkFirebase) startLiveAlerts();

function renderUnitQuestion(question) {
  const card = document.createElement('article');
  card.className = 'qa-card';
  const tags = document.createElement('div');
  tags.className = 'qa-tags';
  const unit = document.createElement('span');
  unit.textContent = question.unit || 'UNIT';
  const topic = document.createElement('span');
  topic.textContent = question.topic || 'QUESTION';
  tags.append(unit, topic);
  const title = document.createElement('h3');
  title.textContent = question.text || '';
  const details = document.createElement('p');
  details.textContent = question.answer || 'Waiting for a lecturer reply.';
  const meta = document.createElement('div');
  meta.className = 'qa-meta';
  const avatar = document.createElement('span');
  avatar.className = 'avatar avatar-tiny';
  avatar.textContent = studentInitials(question.authorName || 'Student');
  const author = document.createElement('strong');
  author.textContent = question.authorName || 'Student';
  const time = document.createElement('time');
  const createdAt = question.createdAt && typeof question.createdAt.toDate === 'function'
    ? question.createdAt.toDate()
    : null;
  time.textContent = createdAt ? createdAt.toLocaleString() : 'Just now';
  meta.append(avatar, author, time);
  card.append(tags, title, details, meta);

  if (question.answer) {
    const replyMeta = document.createElement('div');
    replyMeta.className = 'qa-meta';
    const replyLabel = document.createElement('strong');
    replyLabel.textContent = `Reply · ${question.answeredBy || 'Lecturer'}`;
    const replyTime = document.createElement('time');
    const answeredAt = question.answeredAt && typeof question.answeredAt.toDate === 'function'
      ? question.answeredAt.toDate()
      : null;
    replyTime.textContent = answeredAt ? answeredAt.toLocaleString() : '';
    replyMeta.append(replyLabel, replyTime);
    card.append(replyMeta);
  }
  return card;
}

function startUnitQuestions() {
  if (!window.SomalinkFirebase || unitQuestionsAuthUnsubscribe) return;
  const firebase = window.SomalinkFirebase;
  const fs = firebase.firestore;
  const list = document.getElementById('qa-list');
  const note = document.getElementById('qa-auth-note');
  unitQuestionsAuthUnsubscribe = firebase.authApi.onAuthStateChanged(firebase.auth, (user) => {
    if (unitQuestionsUnsubscribe) {
      unitQuestionsUnsubscribe();
      unitQuestionsUnsubscribe = null;
    }
    list.replaceChildren();
    if (!user) {
      note.hidden = false;
      note.textContent = 'Sign in to ask a question or view class questions and lecturer replies.';
      return;
    }
    note.hidden = true;
    const questionsQuery = fs.query(
      fs.collection(firebase.db, 'unitQuestions'),
      fs.orderBy('createdAt', 'desc'),
      fs.limit(30),
    );
    unitQuestionsUnsubscribe = fs.onSnapshot(questionsQuery, (snapshot) => {
      list.replaceChildren();
      snapshot.forEach((questionDoc) => list.append(renderUnitQuestion(questionDoc.data())));
      if (snapshot.empty) {
        const empty = document.createElement('p');
        empty.className = 'assessment-empty';
        empty.textContent = 'No student questions yet. Ask the first question for your units.';
        list.append(empty);
      }
    }, (error) => {
      console.error('Could not load live student questions.', error);
      note.hidden = false;
      note.textContent = 'Questions could not be loaded. Check your connection and Firestore rules.';
    });
  });
}

window.addEventListener('somalink-firebase-ready', startUnitQuestions);
if (window.SomalinkFirebase) startUnitQuestions();

function readClassSchedule() {
  try {
    const stored = window.localStorage.getItem(scheduleStorageKey);
    if (!stored) return { lessons: [], notifications: [], assessments: [] };
    const schedule = JSON.parse(stored);
    if (!schedule || !Array.isArray(schedule.lessons) || !Array.isArray(schedule.notifications)
        || (schedule.assessments !== undefined && !Array.isArray(schedule.assessments))) {
      throw new TypeError('Saved schedule data has an unexpected format.');
    }
    if (schedule.assessments === undefined) schedule.assessments = [];
    if (!schedule.assessments.every(campusData.isValidScheduledAssessment)) {
      throw new TypeError('Saved assessment schedule data has an unexpected format.');
    }
    return schedule;
  } catch (error) {
    console.error('Could not load the saved Somalink class schedule.', error);
    showToast('Saved class plans could not be loaded from this browser.');
    return { lessons: [], notifications: [], assessments: [] };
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

const adDialog = document.getElementById('ad-dialog');
const adDialogTitle = document.getElementById('ad-dialog-title');
const adPreviewStage = document.getElementById('ad-preview-stage');
const adPreviewStatus = document.getElementById('ad-preview-status');
const adContinue = document.getElementById('ad-continue');
let adTargetUrl = '';
let adCountdownTimer;

function openAdPreview(ad) {
  adTargetUrl = ad.dataset.adUrl;
  adDialogTitle.textContent = ad.dataset.adTitle || 'Sponsored opportunity';
  adContinue.disabled = true;
  adPreviewStatus.textContent = 'Ad preview: 3 seconds remaining';
  adPreviewStage.replaceChildren();
  adPreviewStage.className = `ad-preview-stage ad-preview-${ad.dataset.adKind}`;

  if (ad.dataset.adKind === 'youtube') {
    const videoUrl = new URL(adTargetUrl);
    const videoId = videoUrl.pathname.split('/').filter(Boolean)[0];
    const video = document.createElement('iframe');
    video.title = 'Sponsored video preview';
    video.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&rel=0`;
    video.allow = 'autoplay; encrypted-media; picture-in-picture';
    video.allowFullscreen = true;
    adPreviewStage.append(video);
  } else if (ad.dataset.adKind === 'instagram') {
    const postUrl = new URL(adTargetUrl);
    const embedUrl = `${postUrl.origin}${postUrl.pathname.replace(/\/$/, '')}/embed/captioned/`;
    const post = document.createElement('iframe');
    post.title = 'Instagram sponsored post preview';
    post.src = embedUrl;
    post.allow = 'autoplay; encrypted-media; picture-in-picture';
    post.allowFullscreen = true;
    adPreviewStage.append(post);
  } else {
    const motion = document.createElement('div');
    motion.className = 'ad-preview-motion';
    motion.setAttribute('aria-hidden', 'true');
    ['SCHOLARSHIP', 'COMPUTER SCIENCE', 'STUDY ABROAD'].forEach((label, index) => {
      const frame = document.createElement('div');
      frame.className = `ad-motion-frame ad-motion-frame-${index + 1}`;
      const mark = document.createElement('span');
      mark.className = 'ad-motion-mark';
      mark.textContent = index === 0 ? '✦' : index === 1 ? '</>' : '↗';
      const caption = document.createElement('strong');
      caption.textContent = label;
      frame.append(mark, caption);
      motion.append(frame);
    });
    const copy = document.createElement('div');
    copy.className = 'ad-preview-copy';
    const title = document.createElement('strong');
    title.textContent = adDialogTitle.textContent;
    const description = document.createElement('span');
    description.textContent = 'Sponsored opportunity · Continue to view programme details';
    copy.append(title, description);
    adPreviewStage.append(motion, copy);
  }

  adDialog.showModal();
  let seconds = 3;
  clearInterval(adCountdownTimer);
  adCountdownTimer = setInterval(() => {
    seconds -= 1;
    if (seconds > 0) {
      adPreviewStatus.textContent = `Ad preview: ${seconds} second${seconds === 1 ? '' : 's'} remaining`;
      return;
    }
    clearInterval(adCountdownTimer);
    adPreviewStatus.textContent = 'Ad preview complete';
    adContinue.disabled = false;
  }, 1000);
}

document.querySelectorAll('[data-ad-url]').forEach((ad) => {
  ad.addEventListener('click', () => openAdPreview(ad));
  if (ad.classList.contains('ad-card')) {
    ad.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openAdPreview(ad);
      }
    });
  }
});

document.getElementById('ad-later').addEventListener('click', () => adDialog.close());
adDialog.addEventListener('close', () => {
  clearInterval(adCountdownTimer);
  adPreviewStage.replaceChildren();
});
adContinue.addEventListener('click', () => {
  if (!adTargetUrl) return;
  window.location.assign(adTargetUrl);
});

document.getElementById('today-date').textContent = new Intl.DateTimeFormat('en', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
}).format(new Date()).toUpperCase();

document.getElementById('view-room').addEventListener('click', () => {
  if (!nextHomeLesson) return;
  showToast(`${nextHomeLesson.unit} · ${nextHomeLesson.room} · ${campusData.formatDate(nextHomeLesson.date)} at ${campusData.formatTime(nextHomeLesson.startTime)}.`);
});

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
const studentGroupInput = document.getElementById('student-group');
const studentPictureInput = document.getElementById('student-picture');
const profileFormError = document.getElementById('profile-form-error');
const profilePicturePreview = document.getElementById('profile-picture-preview');
const courseSelect = document.getElementById('course-select');
const yearSelect = document.getElementById('year-select');
const campusSelect = document.getElementById('campus-select');
const semesterSelect = document.getElementById('semester-select');
const studentPasswordInput = document.getElementById('student-password');
const studentAuthStatus = document.getElementById('student-auth-status');
const studentCreateAccountButton = document.getElementById('student-create-account');
const studentSignInButton = document.getElementById('student-sign-in');
const studentSignOutButton = document.getElementById('student-sign-out');
const studentSaveProfileButton = document.getElementById('student-save-profile');
const notificationPreferencesForm = document.getElementById('notification-preferences-form');
const notificationPreferenceInputs = Array.from(notificationPreferencesForm.querySelectorAll('input[type="checkbox"]'));
const studentFlagList = document.getElementById('student-flag-list');
const studentFlagCount = document.getElementById('student-flag-count');
const studentFlagHint = document.getElementById('student-flag-hint');
const studentFlagsError = document.getElementById('student-flags-error');
let studentProfile = {};
let profilePictureData = '';
let cloudProfileLookupRequest = 0;
let signedInStudent = null;
let studentAuthInitialized = false;

function getDefaultNotificationPreferences() {
  return { classReminders: true, lecturerNotices: true, deadlineNudges: true };
}

function notificationPreferencesForStudent(studentId) {
  if (!studentId) return getDefaultNotificationPreferences();
  try {
    const stored = window.localStorage.getItem(`${studentNotificationPreferencesStorageKey}:${studentProfileDocumentId(studentId)}`);
    return stored ? { ...getDefaultNotificationPreferences(), ...JSON.parse(stored) } : getDefaultNotificationPreferences();
  } catch (error) {
    console.error('Could not load student notification preferences.', error);
    return getDefaultNotificationPreferences();
  }
}

function applyNotificationPreferences(preferences) {
  notificationPreferenceInputs.forEach((input, index) => {
    input.checked = [
      preferences.classReminders,
      preferences.lecturerNotices,
      preferences.deadlineNudges,
    ][index] !== false;
  });
}

function currentNotificationPreferences() {
  return {
    classReminders: notificationPreferenceInputs[0].checked,
    lecturerNotices: notificationPreferenceInputs[1].checked,
    deadlineNudges: notificationPreferenceInputs[2].checked,
  };
}

function loadSavedNotificationPreferences(studentId = studentIdInput.value.trim()) {
  if (!studentId) return;
  applyNotificationPreferences(notificationPreferencesForStudent(studentId));
}

function isProfilePictureUrl(value) {
  return typeof value === 'string'
    && (/^data:image\/(?:jpeg|png|webp);base64,/.test(value)
      || /^https:\/\/firebasestorage\.googleapis\.com\//.test(value));
}

function getProfilePictureType(file) {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (supportedTypes.includes(file.type)) return file.type;
  const extensionTypes = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  const extension = file.name.split('.').pop().toLocaleLowerCase();
  return extensionTypes[extension] || '';
}

function studentProfileDocumentId(studentId) {
  return encodeURIComponent(studentId.trim().toLocaleUpperCase());
}

async function loadCloudStudentProfile(studentId) {
  const firebase = window.SomalinkFirebase;
  const user = firebase && firebase.auth.currentUser;
  if (!firebase || !user || !studentId.trim()) return null;
  const fs = firebase.firestore;
  const profileRef = fs.doc(firebase.db, 'studentProfiles', user.uid);
  const snapshot = await fs.getDoc(profileRef);
  if (!snapshot.exists()) return null;
  const profile = snapshot.data();
  return profile.ownerUid === user.uid
    && typeof profile.studentId === 'string'
    && profile.studentId.trim().toLocaleUpperCase() === studentId.trim().toLocaleUpperCase()
    ? profile
    : null;
}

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
  if (isProfilePictureUrl(picture)) {
    const image = document.createElement('img');
    image.src = picture;
    image.alt = `${profile.fullName || 'Student'} profile photo`;
    element.append(image);
  } else {
    element.textContent = studentInitials(profile.fullName || '');
  }
}

function applyStudentProfile(profile) {
  studentProfile = {
    ...profile,
    campus: profile.campus === 'Annex Campus' ? 'Town Campus' : profile.campus,
  };
  studentIdInput.value = profile.studentId || '';
  studentFullNameInput.value = profile.fullName || '';
  studentEmailInput.value = profile.universityEmail || '';
  studentAlternateEmailInput.value = profile.alternateEmail || '';
  studentGroupInput.value = typeof profile.group === 'string' ? campusData.normalizeGroupCode(profile.group) : '';
  if (Array.from(courseSelect.options).some((option) => option.value === profile.course)) courseSelect.value = profile.course;
  if (Array.from(yearSelect.options).some((option) => option.value === String(profile.year))) yearSelect.value = String(profile.year);
  if (Array.from(campusSelect.options).some((option) => option.value === studentProfile.campus)) {
    campusSelect.value = studentProfile.campus;
  }
  if (Array.from(semesterSelect.options).some((option) => option.value === profile.semester)) semesterSelect.value = profile.semester;
  profilePictureData = isProfilePictureUrl(profile.profilePicture)
    ? profile.profilePicture
    : '';
  loadSavedNotificationPreferences(profile.studentId || '');
  if (profile.notificationPreferences && typeof profile.notificationPreferences === 'object') {
    applyNotificationPreferences(profile.notificationPreferences);
  }
  studentPictureInput.required = false;
  renderStudentProfile();
}

function renderStudentProfile() {
  const fullName = studentFullNameInput.value.trim();
  const profile = { ...studentProfile, fullName, profilePicture: profilePictureData };
  const groupCode = campusData.normalizeGroupCode(studentGroupInput.value);
  const groupLabel = groupCode === 'all' ? 'Group not set' : `Group ${groupCode}`;
  document.getElementById('sidebar-student-name').textContent = fullName || 'Complete profile';
  document.getElementById('sidebar-student-course').textContent = `${courseSelect.value} · ${groupLabel}`;
  document.getElementById('profile-display-name').textContent = fullName || 'Your student profile';
  document.getElementById('profile-display-meta').textContent = fullName && studentEmailInput.value
    ? `${courseSelect.value} · Year ${yearSelect.value} · ${groupLabel} · ${studentEmailInput.value}`
    : 'Complete your details so lecturers can identify you.';
  document.getElementById('greeting-title').textContent = `Good morning, ${fullName ? fullName.split(/\s+/)[0] : 'student'}.`;
  setStudentAvatar(document.getElementById('sidebar-student-avatar'), profile);
  setStudentAvatar(document.getElementById('topbar-student-avatar'), profile);
  setStudentAvatar(document.getElementById('profile-student-avatar'), profile);
  if (profilePictureData) setStudentAvatar(profilePicturePreview, profile);
  else profilePicturePreview.textContent = studentInitials(fullName);
}



async function loadStudentProfileFromCloud() {
  const studentId = studentIdInput.value.trim();
  if (!studentId || !window.SomalinkFirebase) return;
  const requestId = ++cloudProfileLookupRequest;
  try {
    const profile = await loadCloudStudentProfile(studentId);
    if (requestId !== cloudProfileLookupRequest
        || studentIdInput.value.trim().toLocaleUpperCase() !== studentId.toLocaleUpperCase()
        || !profile) return;
    if (typeof profile.studentId !== 'string'
        || profile.studentId.trim().toLocaleUpperCase() !== studentId.toLocaleUpperCase()) return;
    applyStudentProfile(profile);
    try {
      window.localStorage.setItem(studentProfileStorageKey, JSON.stringify(profile));
    } catch (error) {
      console.warn('Cloud profile restored, but local profile caching failed.', error);
    }
  } catch (error) {
    console.error('Could not load the student profile from Firebase.', error);
    profileFormError.textContent = 'Could not load the saved profile from the cloud. Check your connection and Firebase access rules.';
    profileFormError.hidden = false;
  }
}

function showStudentAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already uses this email. Sign in instead.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/operation-not-allowed': 'Email and password sign-in is not enabled in Firebase Authentication.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/network-request-failed': 'Could not reach Firebase. Check your internet connection.',
  };
  showToast(messages[error.code] || 'Account request failed. Check the email, password, and Firebase Authentication settings.');
}

function initializeStudentAuthentication(firebase) {
  if (studentAuthInitialized) return;
  studentAuthInitialized = true;
  firebase.authApi.onAuthStateChanged(firebase.auth, async (user) => {
    const previousUser = signedInStudent;
    signedInStudent = user;
    studentAuthStatus.textContent = user ? `Signed in · ${user.email}` : 'Not signed in';
    studentEmailInput.readOnly = Boolean(user);
    studentSaveProfileButton.disabled = !user;
    studentCreateAccountButton.hidden = Boolean(user);
    studentSignInButton.hidden = Boolean(user);
    studentSignOutButton.hidden = !user;
    if (!user) {
      try {
        window.localStorage.removeItem(studentProfileStorageKey);
      } catch (error) {
        console.warn('Could not clear the local student profile cache after sign-out.', error);
      }
      applyStudentProfile({});
      if (previousUser) applyNotificationPreferences(getDefaultNotificationPreferences());
      studentPasswordInput.value = '';
      return;
    }

    const enteredEmail = studentEmailInput.value.trim().toLocaleLowerCase();
    if (enteredEmail && enteredEmail !== (user.email || '').toLocaleLowerCase()) {
      applyStudentProfile({});
    }
    studentEmailInput.value = user.email || '';
    try {
      const fs = firebase.firestore;
      const snapshot = await fs.getDoc(fs.doc(firebase.db, 'studentProfiles', user.uid));
      if (!firebase.auth.currentUser || firebase.auth.currentUser.uid !== user.uid || !snapshot.exists()) return;
      const profile = snapshot.data();
      if (profile.ownerUid !== user.uid) {
        throw new TypeError('The saved student profile owner does not match the signed-in account.');
      }
      applyStudentProfile(profile);
      try {
        window.localStorage.setItem(studentProfileStorageKey, JSON.stringify(profile));
      } catch (error) {
        console.warn('Cloud profile restored, but local profile caching failed.', error);
      }
      showToast(`Welcome back, ${profile.fullName || user.email}. Your profile was restored.`);
    } catch (error) {
      console.error('Could not restore the signed-in student profile.', error);
      profileFormError.textContent = 'Signed in, but the cloud profile could not be loaded. Check Firestore rules.';
      profileFormError.hidden = false;
    }
  });
}

async function createStudentAccount() {
  const firebase = window.SomalinkFirebase;
  const email = studentEmailInput.value.trim().toLocaleLowerCase();
  const password = studentPasswordInput.value;
  if (!firebase || !email || !studentEmailInput.checkValidity() || password.length < 6) {
    showToast('Enter a valid university email and a password of at least 6 characters.');
    return;
  }
  try {
    await firebase.authReady;
    await firebase.authApi.createUserWithEmailAndPassword(firebase.auth, email, password);
    studentPasswordInput.value = '';
    showToast('Account created. Complete your profile, then save it.');
  } catch (error) {
    console.error('Could not create student Firebase account.', error);
    showStudentAuthError(error);
  }
}

async function signInStudent() {
  const firebase = window.SomalinkFirebase;
  const email = studentEmailInput.value.trim().toLocaleLowerCase();
  const password = studentPasswordInput.value;
  if (!firebase || !email || !studentEmailInput.checkValidity() || !password) {
    showToast('Enter your university email and password.');
    return;
  }
  try {
    await firebase.authReady;
    await firebase.authApi.signInWithEmailAndPassword(firebase.auth, email, password);
    studentPasswordInput.value = '';
  } catch (error) {
    console.error('Could not sign in student Firebase account.', error);
    showStudentAuthError(error);
  }
}

try {
  applyStudentProfile(parseStudentProfile(window.localStorage.getItem(studentProfileStorageKey)));
} catch (error) {
  console.error('Could not load the saved student profile.', error);
  profileFormError.textContent = 'Saved profile details could not be loaded from this browser.';
  profileFormError.hidden = false;
  showToast('Student profile could not be loaded from this browser.');
}

studentIdInput.addEventListener('blur', loadStudentProfileFromCloud);
studentIdInput.addEventListener('input', () => loadSavedNotificationPreferences());
studentCreateAccountButton.addEventListener('click', createStudentAccount);
studentSignInButton.addEventListener('click', signInStudent);
studentSignOutButton.addEventListener('click', async () => {
  const firebase = window.SomalinkFirebase;
  if (!firebase) return;
  try {
    await firebase.authReady;
    await firebase.authApi.signOut(firebase.auth);
    showToast('Signed out. Your saved profile remains in your account.');
  } catch (error) {
    console.error('Could not sign out student account.', error);
    showToast('Could not sign out. Try again.');
  }
});
window.addEventListener('somalink-firebase-ready', (event) => {
  initializeStudentAuthentication(window.SomalinkFirebase);
});
if (window.SomalinkFirebase) initializeStudentAuthentication(window.SomalinkFirebase);

function notificationMatchesProfile(notification) {
  const course = document.getElementById('course-select').value;
  const year = document.getElementById('year-select').value;
  const studentGroup = campusData.normalizeGroupCode(studentGroupInput.value);
  const targetGroup = campusData.normalizeGroupCode(notification.group);
  return (notification.course === 'all' || notification.course === course)
    && (notification.year === 'all' || notification.year === year)
    && (targetGroup === 'all' || targetGroup === studentGroup);
}

function getHomeReminderEvents(now) {
  const lessons = classSchedule.lessons
    .filter((lesson) => lesson.status !== 'cancelled' && notificationMatchesProfile(lesson))
    .map((lesson) => ({
      kind: 'lesson',
      item: lesson,
      startsAt: new Date(`${lesson.date}T${lesson.startTime}:00`),
      endsAt: new Date(`${lesson.date}T${lesson.endTime}:00`)
    }));
  const assessments = classSchedule.assessments
    .filter((assessment) => assessment.status === 'scheduled' && notificationMatchesProfile(assessment))
    .map((assessment) => ({
      kind: 'assessment',
      item: assessment,
      startsAt: new Date(`${assessment.date}T${assessment.startTime}:00`),
      endsAt: new Date(`${assessment.date}T${assessment.endTime}:00`)
    }));
  return [...lessons, ...assessments]
    .filter((event) => Number.isFinite(event.startsAt.getTime())
      && Number.isFinite(event.endsAt.getTime())
      && event.endsAt > now)
    .sort((first, second) => first.startsAt - second.startsAt);
}

function formatReminderCountdown(milliseconds) {
  if (milliseconds <= 0) return 'Starting now';
  const seconds = Math.floor(milliseconds / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${remainingSeconds}s`;
  return `${remainingSeconds}s`;
}

function getReminderUrgency(milliseconds) {
  if (milliseconds <= 0) return 'live';
  const shareOfDay = Math.min(1, milliseconds / 86400000);
  if (shareOfDay <= 0.1) return 'red';
  if (shareOfDay <= 0.6) return 'orange';
  return 'green';
}

function updateHomeCountdowns(now = new Date()) {
  let shouldRerender = false;
  document.querySelectorAll('.event-reminder-button').forEach((button) => {
    const startsAt = new Date(button.dataset.startsAt);
    const endsAt = new Date(button.dataset.endsAt);
    if (now >= endsAt) {
      shouldRerender = true;
      return;
    }
    const remaining = startsAt - now;
    button.dataset.urgency = remaining <= 0 ? 'live' : getReminderUrgency(remaining);
    const countdown = button.querySelector('.event-reminder-countdown');
    countdown.textContent = remaining <= 0 ? 'In progress' : formatReminderCountdown(remaining);
  });

  if (nextHomeLesson) {
    const remaining = new Date(`${nextHomeLesson.date}T${nextHomeLesson.startTime}:00`) - now;
    const countdown = document.getElementById('countdown');
    const unit = document.getElementById('countdown-unit');
    const countdownRing = document.getElementById('countdown-ring');
    countdownRing.dataset.urgency = remaining <= 0 ? 'live' : getReminderUrgency(remaining);
    if (remaining <= 0) {
      countdown.textContent = 'NOW';
      unit.textContent = 'LIVE';
    } else if (remaining >= 86400000) {
      countdown.textContent = String(Math.floor(remaining / 86400000));
      unit.textContent = 'DAYS';
    } else if (remaining >= 3600000) {
      countdown.textContent = String(Math.floor(remaining / 3600000));
      unit.textContent = 'HRS';
    } else {
      countdown.textContent = String(Math.max(1, Math.ceil(remaining / 60000)));
      unit.textContent = 'MIN';
    }
  } else {
    document.getElementById('countdown-ring').removeAttribute('data-urgency');
  }
  if (shouldRerender) renderHomeReminders();
}

function renderHomeReminders() {
  const list = document.getElementById('home-event-reminders');
  const hero = document.getElementById('next-class-card');
  const now = new Date();
  const events = getHomeReminderEvents(now);
  list.replaceChildren();

  if (events.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'reminder-empty';
    empty.textContent = 'No upcoming lessons, CATs, or exams are scheduled for your cohort.';
    list.append(empty);
  }

  events.forEach((event) => {
    const { item } = event;
    const button = document.createElement('button');
    button.className = 'event-reminder-button';
    button.type = 'button';
    button.dataset.startsAt = event.startsAt.toISOString();
    button.dataset.endsAt = event.endsAt.toISOString();
    button.dataset.urgency = getReminderUrgency(event.startsAt - now);
    const kind = document.createElement('span');
    kind.className = 'event-reminder-kind';
    kind.textContent = event.kind === 'lesson' ? 'LESSON' : item.assessmentType.toLocaleUpperCase();
    const title = document.createElement('strong');
    title.className = 'event-reminder-title';
    title.textContent = event.kind === 'lesson' ? item.unit : `${item.unit} · ${item.title}`;
    const details = document.createElement('span');
    details.className = 'event-reminder-details';
    const dateLabel = item.date === campusData.localDateValue(now)
      ? 'Today'
      : item.date === campusData.localDateValue(campusData.addDays(now, 1))
        ? 'Tomorrow'
        : campusData.formatDate(item.date);
    const venue = event.kind === 'lesson' ? ` · ${item.room}` : '';
    const contact = event.kind === 'lesson'
      ? item.lecturer
      : Array.isArray(item.invigilators)
        ? `Invigilators: ${item.invigilators.join(', ')}`
        : item.lecturer;
    details.textContent = `${dateLabel} · ${campusData.formatTime(item.startTime)}–${campusData.formatTime(item.endTime)}${venue} · ${contact}`;
    const countdown = document.createElement('span');
    countdown.className = 'event-reminder-countdown';
    countdown.textContent = event.startsAt <= now ? 'In progress' : formatReminderCountdown(event.startsAt - now);
    button.append(kind, title, details, countdown);
    list.append(button);
  });

  const nextLesson = events.find((event) => event.kind === 'lesson');
  nextHomeLesson = nextLesson ? nextLesson.item : null;
  hero.classList.toggle('has-no-next-class', !nextHomeLesson);
  document.getElementById('next-class-status').textContent = nextHomeLesson ? 'UP NEXT' : 'UOE CAMPUS';
  if (nextHomeLesson) {
    document.getElementById('next-class-title').textContent = nextHomeLesson.unit;
    document.getElementById('next-class-room').textContent = nextHomeLesson.room;
    document.getElementById('next-class-lecturer').textContent = nextHomeLesson.lecturer;
    document.getElementById('next-class-divider').hidden = false;
    document.getElementById('next-class-lecturer').hidden = false;
    document.getElementById('view-room').hidden = false;
  } else {
    document.getElementById('next-class-title').textContent = 'Your campus, your next step.';
    document.getElementById('next-class-room').textContent = 'Upcoming class reminders will appear here.';
    document.getElementById('next-class-divider').hidden = true;
    document.getElementById('next-class-lecturer').hidden = true;
    document.getElementById('view-room').hidden = true;
  }
  updateHomeCountdowns(now);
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
    title.textContent = `${flag.reason}${flag.unit ? ` · ${flag.unit}` : ''}${flag.assessmentType ? ` · ${flag.assessmentType}` : ''}`;
    const status = document.createElement('span');
    status.className = 'assessment-record-status';
    status.textContent = flag.read ? 'Reviewed' : 'New';
    const details = document.createElement('span');
    details.className = 'student-flag-message';
    details.textContent = flag.details;
    if (flag.assessmentStatus === 'awaiting') {
      details.textContent += ' Lecturer status: mark missing.';
    } else if (flag.assessmentStatus === 'missed') {
      details.textContent += ' Lecturer status: missed assessment.';
    } else if (flag.assessmentStatus === 'received' && Number.isFinite(flag.mark) && Number.isFinite(flag.outOf)) {
      details.textContent += ` Lecturer-recorded mark: ${flag.mark} / ${flag.outOf}.`;
    }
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

const assessmentJourney = document.getElementById('assessment-journey');
const assessmentJourneyHint = document.getElementById('assessment-journey-hint');
const assessmentJourneyError = document.getElementById('assessment-journey-error');
const journeyUnits = ['MATH111', 'MATH112', 'COMP111', 'COMP112', 'PHY111', 'STAT111', 'SHUM111', 'PHY PRAC'];
const unitGrid = document.getElementById('unit-grid');
const journeyProgressError = document.getElementById('journey-progress-error');
const journeyOverallPercent = document.getElementById('journey-overall-percent');
const journeyOverallTrack = document.getElementById('journey-overall-track');
const journeyOverallTrackContainer = journeyOverallTrack.parentElement;
const journeyUnitsUpdated = document.getElementById('journey-units-updated');

function readLecturerUnitProgress() {
  const stored = window.localStorage.getItem(unitProgressStorageKey);
  if (!stored) return [];
  const records = JSON.parse(stored);
  const validRecord = (record) => record
    && typeof record.id === 'string'
    && (record.studentId === undefined || typeof record.studentId === 'string')
    && ['BSc Computer Science', 'BSc Mathematics', 'BSc Education'].includes(record.course)
    && [1, 2, 3, 4].includes(Number(record.year))
    && [1, 2].includes(Number(record.semester))
    && journeyUnits.includes(record.unit)
    && Number.isInteger(record.scale)
    && record.scale >= 1
    && record.scale <= 10
    && typeof record.lecturer === 'string'
    && typeof record.createdAt === 'string'
    && !Number.isNaN(Date.parse(record.createdAt));
  if (!Array.isArray(records) || !records.every(validRecord)) {
    throw new TypeError('Saved lecturer unit progress has an unexpected format.');
  }
  return records;
}

function renderUnitProgress() {
  unitGrid.replaceChildren();
  journeyProgressError.hidden = true;
  const course = courseSelect.value;
  const year = Number(yearSelect.value);
  const semester = Number(semesterSelect.value.replace('Semester ', ''));
  document.getElementById('journey-semester-label').textContent = `SEMESTER ${semester}`;
  document.querySelector('[data-view-panel="journey"] .eyebrow').textContent = `${course.toLocaleUpperCase()} · YEAR ${year}`;

  let records;
  try {
    records = readLecturerUnitProgress().filter((record) => (
      record.course === course
      && Number(record.year) === year
      && Number(record.semester) === semester
    ));
  } catch (error) {
    console.error('Could not load lecturer unit progress.', error);
    journeyProgressError.hidden = false;
    journeyOverallPercent.textContent = 'Unavailable';
    journeyUnitsUpdated.textContent = `— / ${journeyUnits.length}`;
    journeyOverallTrackContainer.setAttribute('aria-valuenow', '0');
    journeyOverallTrack.style.width = '0%';
    return;
  }

  const latestByUnit = new Map();
  records.forEach((record) => {
    const current = latestByUnit.get(record.unit);
    if (!current || record.createdAt > current.createdAt) latestByUnit.set(record.unit, record);
  });
  let totalPercent = 0;
  journeyUnits.forEach((unit) => {
    const record = latestByUnit.get(unit);
    const percent = record ? record.scale * 10 : 0;
    totalPercent += percent;
    const category = unit.startsWith('COMP') ? 'computing' : unit.startsWith('SHUM') ? 'common' : 'science';
    const label = category === 'computing' ? 'COMPUTING' : category === 'common' ? 'COMMON UNIT' : 'MATHEMATICS & SCIENCE';
    const card = document.createElement('article');
    card.className = 'unit-card';
    card.dataset.category = category;

    const head = document.createElement('div');
    head.className = 'unit-card-head';
    const code = document.createElement('span');
    code.className = 'unit-code';
    code.textContent = unit === 'PHY PRAC' ? 'PHY' : unit.slice(0, 4);
    const details = document.createElement('div');
    const categoryLabel = document.createElement('span');
    categoryLabel.textContent = label;
    const heading = document.createElement('h3');
    heading.textContent = unit;
    details.append(categoryLabel, heading);
    const percentage = document.createElement('strong');
    percentage.className = 'unit-percent';
    percentage.textContent = `${percent}%`;
    head.append(code, details, percentage);

    const progressTrack = document.createElement('div');
    progressTrack.className = 'progress-track';
    progressTrack.setAttribute('role', 'progressbar');
    progressTrack.setAttribute('aria-label', `${unit} syllabus progress`);
    progressTrack.setAttribute('aria-valuemin', '0');
    progressTrack.setAttribute('aria-valuemax', '100');
    progressTrack.setAttribute('aria-valuenow', String(percent));
    const progressBar = document.createElement('span');
    progressBar.style.width = `${percent}%`;
    progressTrack.append(progressBar);

    const meta = document.createElement('p');
    meta.className = 'unit-progress-meta';
    meta.textContent = record
      ? `Scale ${record.scale}/10 · ${record.lecturer} · Updated ${new Date(record.createdAt).toLocaleDateString()}`
      : 'No lecturer update yet.';
    card.append(head, progressTrack, meta);
    unitGrid.append(card);
  });

  const overallPercent = Math.round(totalPercent / journeyUnits.length);
  journeyOverallPercent.textContent = `${overallPercent}%`;
  journeyUnitsUpdated.textContent = `${latestByUnit.size} / ${journeyUnits.length}`;
  journeyOverallTrackContainer.setAttribute('aria-valuenow', String(overallPercent || 0));
  journeyOverallTrack.style.width = `${overallPercent || 0}%`;
}

function readLecturerAssessmentRecords() {
  const stored = window.localStorage.getItem(assessmentRecordsStorageKey);
  if (!stored) return [];
  const records = JSON.parse(stored);
  const validRecord = (record) => record
    && typeof record.id === 'string'
    && typeof record.studentId === 'string'
    && [1, 2, 3, 4].includes(Number(record.year))
    && (record.semester === undefined || [1, 2].includes(Number(record.semester)))
    && journeyUnits.includes(record.unit)
    && ['CAT', 'Exam'].includes(record.assessmentType)
    && typeof record.title === 'string'
    && ['received', 'awaiting', 'missed'].includes(record.status)
    && (record.mark === null || Number.isFinite(record.mark))
    && (record.outOf === null || Number.isFinite(record.outOf))
    && typeof record.lecturer === 'string'
    && typeof record.createdAt === 'string'
    && !Number.isNaN(Date.parse(record.createdAt));
  if (!Array.isArray(records) || !records.every(validRecord)) {
    throw new TypeError('Saved lecturer assessment records have an unexpected format.');
  }
  return records;
}

function renderAssessmentJourney() {
  assessmentJourney.replaceChildren();
  assessmentJourneyError.hidden = true;
  const studentId = studentIdInput.value.trim().toLocaleUpperCase();
  assessmentJourneyHint.hidden = Boolean(studentId);
  if (!studentId) return;

  let records;
  try {
    records = readLecturerAssessmentRecords()
      .filter((record) => record.studentId.trim().toLocaleUpperCase() === studentId);
  } catch (error) {
    console.error('Could not load lecturer assessment records.', error);
    assessmentJourneyError.hidden = false;
    return;
  }

  const statusLabels = {
    received: 'Mark received',
    awaiting: 'Mark missing',
    missed: 'MISSED'
  };
  for (let year = 1; year <= 4; year += 1) {
    const yearSection = document.createElement('section');
    yearSection.className = 'assessment-year';
    const heading = document.createElement('h3');
    heading.textContent = `Year ${year}`;
    yearSection.append(heading);
    const semesters = [
      { value: 1, title: 'Semester 1' },
      { value: 2, title: 'Semester 2' }
    ];
    if (records.some((record) => Number(record.year) === year && record.semester === undefined)) {
      semesters.push({ value: null, title: 'Semester not recorded' });
    }
    semesters.forEach((semester) => {
      const semesterSection = document.createElement('section');
      semesterSection.className = 'assessment-semester';
      const semesterHeading = document.createElement('h4');
      semesterHeading.textContent = semester.title;
      semesterSection.append(semesterHeading);
      const unitGrid = document.createElement('div');
      unitGrid.className = 'assessment-unit-grid';
      journeyUnits.forEach((unit) => {
        const unitCard = document.createElement('article');
        unitCard.className = 'assessment-unit-card';
        const unitHeading = document.createElement('h5');
        unitHeading.textContent = unit;
        unitCard.append(unitHeading);
        const unitRecords = records
          .filter((record) => Number(record.year) === year
            && record.unit === unit
            && (semester.value === null
              ? record.semester === undefined
              : Number(record.semester) === semester.value))
          .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
        if (unitRecords.length === 0) {
          const empty = document.createElement('p');
          empty.className = 'assessment-unit-empty';
          empty.textContent = 'No lecturer records yet.';
          unitCard.append(empty);
        }
        unitRecords.forEach((record) => {
          const entry = document.createElement('div');
          entry.className = `assessment-journey-record${record.status === 'missed' ? ' is-missed' : ''}`;
          const name = document.createElement('strong');
          name.textContent = `${record.assessmentType} · ${record.title}`;
          const status = document.createElement('span');
          status.className = `assessment-record-status${record.status === 'received' ? ' is-received' : record.status === 'missed' ? ' is-missed' : ''}`;
          status.textContent = statusLabels[record.status];
          entry.append(name, status);
          if (record.status === 'received' && record.mark !== null && record.outOf !== null) {
            const mark = document.createElement('small');
            mark.textContent = `Mark: ${record.mark} / ${record.outOf}`;
            entry.append(mark);
          }
          const lecturer = document.createElement('small');
          lecturer.textContent = `${record.lecturer} · ${new Date(record.createdAt).toLocaleDateString()}`;
          entry.append(lecturer);
          unitCard.append(entry);
        });
        unitGrid.append(unitCard);
      });
      semesterSection.append(unitGrid);
      yearSection.append(semesterSection);
    });
    assessmentJourney.append(yearSection);
  }
}

renderAssessmentJourney();
renderUnitProgress();
studentIdInput.addEventListener('input', renderAssessmentJourney);
studentIdInput.addEventListener('input', renderUnitProgress);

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
renderHomeReminders();
window.setInterval(updateHomeCountdowns, 1000);
document.getElementById('home-event-reminders').addEventListener('click', (event) => {
  const button = event.target.closest('.event-reminder-button');
  if (!button) return;
  showToast(`${button.querySelector('.event-reminder-kind').textContent}: ${button.querySelector('.event-reminder-title').textContent} · ${button.querySelector('.event-reminder-details').textContent}`);
});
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
  renderHomeReminders();
});

window.addEventListener('storage', (event) => {
  if (event.key === studentFlagsStorageKey) renderStudentFlags();
  if (event.key === assessmentRecordsStorageKey) renderAssessmentJourney();
  if (event.key === unitProgressStorageKey) renderUnitProgress();
  if (event.key === studentProfileStorageKey) {
    try {
      studentPictureInput.value = '';
      applyStudentProfile(parseStudentProfile(event.newValue));
      renderNotifications();
      renderHomeReminders();
    } catch (error) {
      console.error('Could not reload the saved student profile.', error);
      profileFormError.textContent = 'Updated profile details could not be loaded from this browser.';
      profileFormError.hidden = false;
      showToast('Updated student profile could not be loaded.');
    }
    renderStudentFlags();
    renderAssessmentJourney();
    renderUnitProgress();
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

document.getElementById('reminder-button').addEventListener('click', () => {
  const deadlineList = document.querySelector('.deadline-list');
  deadlineList.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Choose a deadline below and tap “Remind me”.');
});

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

document.getElementById('question-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = document.getElementById('question-text').value.trim();
  if (!text) return;
  const firebase = window.SomalinkFirebase;
  if (!signedInStudent || !firebase) {
    showToast('Sign in to your student account before posting a question.');
    return;
  }
  const unit = document.getElementById('question-unit').value.split(' · ')[0];
  const topic = document.getElementById('question-topic').value.toUpperCase();
  try {
    const fs = firebase.firestore;
    await fs.addDoc(fs.collection(firebase.db, 'unitQuestions'), {
      unit,
      topic,
      text,
      authorUid: signedInStudent.uid,
      authorName: studentFullNameInput.value.trim() || signedInStudent.displayName || 'Student',
      createdAt: fs.serverTimestamp(),
      answer: '',
    });
    document.getElementById('question-form').reset();
    questionDialog.close();
    showToast('Your question was shared with the lecturers.');
  } catch (error) {
    console.error('Could not post student unit question.', error);
    showToast('Question was not sent. Check your connection and Firestore rules.');
  }
});

studentPictureInput.addEventListener('change', () => {
  const file = studentPictureInput.files[0];
  if (!file) return;
  if (!getProfilePictureType(file) || file.size > 1024 * 1024) {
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
studentGroupInput.addEventListener('input', () => {
  renderStudentProfile();
  renderNotifications();
  renderHomeReminders();
});
[courseSelect, yearSelect, semesterSelect].forEach((select) => select.addEventListener('change', () => {
  renderStudentProfile();
  renderNotifications();
  renderHomeReminders();
  renderUnitProgress();
}));

document.getElementById('profile-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  profileFormError.hidden = true;
  if (!signedInStudent) {
    profileFormError.textContent = 'Create an account or sign in before saving your profile.';
    profileFormError.hidden = false;
    return;
  }
  const groupCode = campusData.normalizeGroupCode(studentGroupInput.value);
  if (!studentFullNameInput.value.trim() || !studentIdInput.value.trim() || !studentEmailInput.value.trim()) {
    profileFormError.textContent = 'Enter your full name, student number, and university email before saving.';
    profileFormError.hidden = false;
    return;
  }
  if ((signedInStudent.email || '').toLocaleLowerCase() !== studentEmailInput.value.trim().toLocaleLowerCase()) {
    profileFormError.textContent = 'Your profile email must match the signed-in account.';
    profileFormError.hidden = false;
    return;
  }
  if (groupCode === 'all') {
    profileFormError.textContent = 'Enter your specific class group code, such as A4, before saving.';
    profileFormError.hidden = false;
    return;
  }
  const selectedPicture = studentPictureInput.files[0];
  const pictureType = selectedPicture ? getProfilePictureType(selectedPicture) : '';
  if (selectedPicture && (!pictureType || selectedPicture.size > 1024 * 1024)) {
    profileFormError.textContent = 'Choose a JPG, PNG, or WebP photo no larger than 1 MB.';
    profileFormError.hidden = false;
    return;
  }
  if (!selectedPicture && !profilePictureData) {
    profileFormError.textContent = 'Select a JPG, PNG, or WebP profile photo before saving.';
    profileFormError.hidden = false;
    studentPictureInput.focus();
    return;
  }
  const firebase = window.SomalinkFirebase;
  if (!firebase) {
    profileFormError.textContent = 'Firebase is still connecting. Wait a moment, then save your profile again.';
    profileFormError.hidden = false;
    return;
  }
  const studentId = studentIdInput.value.trim().toLocaleUpperCase();
  const photoPath = `student-profile-photos/${signedInStudent.uid}`;
  let cloudPictureUrl = profilePictureData;
  try {
    if (selectedPicture) {
      const photoRef = firebase.storageApi.ref(firebase.storage, photoPath);
      const uploaded = await firebase.storageApi.uploadBytes(photoRef, selectedPicture, {
        contentType: pictureType,
      });
      cloudPictureUrl = await firebase.storageApi.getDownloadURL(uploaded.ref);
    } else if (/^data:image\/(?:jpeg|png|webp);base64,/.test(profilePictureData)) {
      const photoRef = firebase.storageApi.ref(firebase.storage, photoPath);
      const uploaded = await firebase.storageApi.uploadString(photoRef, profilePictureData, 'data_url');
      cloudPictureUrl = await firebase.storageApi.getDownloadURL(uploaded.ref);
    }
  } catch (error) {
    console.error('Could not upload the student profile photo to Firebase Storage.', error);
    profileFormError.textContent = 'Photo upload failed. Check that Firebase Storage is enabled and its rules allow profile photo uploads.';
    profileFormError.hidden = false;
    return;
  }
  const profile = {
    studentId,
    ownerUid: signedInStudent.uid,
    fullName: studentFullNameInput.value.trim(),
    universityEmail: studentEmailInput.value.trim(),
    alternateEmail: studentAlternateEmailInput.value.trim(),
    course: courseSelect.value,
    year: yearSelect.value,
    group: groupCode,
    campus: campusSelect.value,
    semester: semesterSelect.value,
    profilePicture: cloudPictureUrl,
    notificationPreferences: currentNotificationPreferences(),
  };
  try {
    const fs = firebase.firestore;
    await fs.setDoc(fs.doc(firebase.db, 'studentProfiles', signedInStudent.uid), {
      ...profile,
      updatedAt: fs.serverTimestamp(),
    });
  } catch (error) {
    console.error('Could not save the student profile to Firestore.', error);
    profileFormError.textContent = 'Profile sync failed. Check your connection and Firestore rules, then try saving again.';
    profileFormError.hidden = false;
    return;
  }
  try {
    window.localStorage.setItem(studentProfileStorageKey, JSON.stringify(profile));
  } catch (error) {
    console.warn('Cloud profile saved, but local profile caching failed.', error);
  }
  profilePictureData = cloudPictureUrl;
  studentPictureInput.required = false;
  applyStudentProfile(profile);
  renderNotifications();
  renderHomeReminders();
  renderStudentFlags();
  renderAssessmentJourney();
  renderAssessmentJourney();
  showToast('Student profile saved. Lecturers can identify you by student number.');
});

async function saveNotificationPreferences(showConfirmation) {
  const studentId = studentIdInput.value.trim();
  if (!studentId) {
    if (showConfirmation) showToast('Add your student number to save notification preferences.');
    return;
  }
  const preferences = currentNotificationPreferences();
  try {
    window.localStorage.setItem(
      `${studentNotificationPreferencesStorageKey}:${studentProfileDocumentId(studentId)}`,
      JSON.stringify(preferences),
    );
  } catch (error) {
    console.error('Could not save student notification preferences locally.', error);
    showToast('Could not save notification preferences on this device.');
    return;
  }
  if (window.SomalinkFirebase && signedInStudent) {
    try {
      const firebase = window.SomalinkFirebase;
      const fs = firebase.firestore;
      const profileRef = fs.doc(firebase.db, 'studentProfiles', signedInStudent.uid);
      const existingProfile = await fs.getDoc(profileRef);
      if (!existingProfile.exists() || existingProfile.data().ownerUid !== signedInStudent.uid) {
        if (showConfirmation) showToast('Save your student profile first to sync these settings across devices.');
        return;
      }
      await fs.setDoc(profileRef, {
        notificationPreferences: preferences,
        updatedAt: fs.serverTimestamp(),
      }, { merge: true });
    } catch (error) {
      console.error('Could not sync student notification preferences to Firebase.', error);
      showToast('Saved on this device, but cloud sync failed. Check Firebase rules.');
      return;
    }
  }
  if (showConfirmation) showToast('Notification preferences saved.');
}

notificationPreferencesForm.addEventListener('submit', (event) => {
  event.preventDefault();
  saveNotificationPreferences(true);
});
notificationPreferenceInputs.forEach((input) => {
  input.addEventListener('change', () => saveNotificationPreferences(false));
});

const settingsTabs = document.querySelectorAll('[data-settings-target]');
const settingsPanels = document.querySelectorAll('[data-settings-panel]');

function activateSettingsTab(name, focusTab = false) {
  settingsTabs.forEach((tab) => {
    const active = tab.dataset.settingsTarget === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focusTab) tab.focus();
  });
  settingsPanels.forEach((panel) => {
    const active = panel.dataset.settingsPanel === name;
    panel.hidden = !active;
  });
}

settingsTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateSettingsTab(tab.dataset.settingsTarget));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex;
    if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = settingsTabs.length - 1;
    else if (event.key === 'ArrowRight') nextIndex = (index + 1) % settingsTabs.length;
    else nextIndex = (index - 1 + settingsTabs.length) % settingsTabs.length;
    activateSettingsTab(settingsTabs[nextIndex].dataset.settingsTarget, true);
  });
});
const activeSettingsTab = document.querySelector('[data-settings-target].is-active');
activateSettingsTab(activeSettingsTab ? activeSettingsTab.dataset.settingsTarget : 'course');
