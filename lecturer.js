const campusData = window.SomalinkCampus;
const scheduleStorageKey = campusData.scheduleStorageKey;
const studentFlagsStorageKey = campusData.studentFlagsStorageKey;
const studentProfileStorageKey = campusData.studentProfileStorageKey;
const assessmentRecordsStorageKey = campusData.assessmentRecordsStorageKey;
const unitProgressStorageKey = campusData.unitProgressStorageKey;
const assessmentEntryPreferencesStorageKey = 'somalink-assessment-entry-preferences-v1';
const lecturerProfileStorageKey = 'somalink-lecturer-profile-v1';
const toast = document.getElementById('toast');
const venueList = document.getElementById('venue-groups');
const venueDateInput = document.getElementById('venue-date');
const lessonRoomInput = document.getElementById('lesson-room');
const lessonDialog = document.getElementById('lesson-dialog');
const lessonForm = document.getElementById('lesson-form');
const lessonDateInput = document.getElementById('lesson-date');
const lessonCourseInput = document.getElementById('lesson-course');
const lessonYearInput = document.getElementById('lesson-year');
const lessonGroupInput = document.getElementById('lesson-group');
const lessonStartInput = document.getElementById('lesson-start');
const lessonEndInput = document.getElementById('lesson-end');
const assessmentScheduleForm = document.getElementById('assessment-schedule-form');
const assessmentScheduleDateInput = document.getElementById('schedule-assessment-date');
const assessmentScheduleCourseInput = document.getElementById('schedule-assessment-course');
const assessmentScheduleYearInput = document.getElementById('schedule-assessment-year');
const assessmentScheduleGroupInput = document.getElementById('schedule-assessment-group');
const scheduledAssessmentList = document.getElementById('scheduled-assessment-list');
const scheduledAssessmentCount = document.getElementById('scheduled-assessment-count');
const studentFlagForm = document.getElementById('student-flag-form');
const studentFlagList = document.getElementById('lecturer-flag-list');
const studentFlagCount = document.getElementById('lecturer-flag-count');
const studentFlagError = document.getElementById('student-flag-error');
const flagStudentIdInput = document.getElementById('flag-student-id');
const studentProfileLookup = document.getElementById('student-profile-lookup');
const studentProfileLookupMessage = document.getElementById('student-profile-lookup-message');
const studentLookupAvatar = document.getElementById('student-lookup-avatar');
const studentLookupName = document.getElementById('student-lookup-name');
const studentLookupMeta = document.getElementById('student-lookup-meta');
const studentLookupEmail = document.getElementById('student-lookup-email');
const studentLookupAlternateEmail = document.getElementById('student-lookup-alternate-email');
const flagAssessmentTypeInput = document.getElementById('flag-assessment-type');
const flagAssessmentStatusInput = document.getElementById('flag-assessment-status');
const flagAssessmentMarkInput = document.getElementById('flag-assessment-mark');
const flagAssessmentOutOfInput = document.getElementById('flag-assessment-out-of');
const assessmentRecordForm = document.getElementById('assessment-record-form');
const unitProgressForm = document.getElementById('unit-progress-form');
const unitProgressError = document.getElementById('unit-progress-error');
const unitProgressList = document.getElementById('unit-progress-list');
const unitProgressCount = document.getElementById('unit-progress-count');
const progressLecturerInput = document.getElementById('progress-lecturer');
const progressCourseInput = document.getElementById('progress-course');
const progressUnitInput = document.getElementById('progress-unit');
const progressYearInput = document.getElementById('progress-year');
const progressSemesterInput = document.getElementById('progress-semester');
const progressScaleInput = document.getElementById('progress-scale');
const assessmentRecordError = document.getElementById('assessment-record-error');
const assessmentRecordList = document.getElementById('assessment-record-list');
const assessmentRecordCount = document.getElementById('assessment-record-count');
const recordStudentIdInput = document.getElementById('record-student-id');
const recordLecturerInput = document.getElementById('record-lecturer');
const recordYearInput = document.getElementById('record-year');
const recordSemesterInput = document.getElementById('record-semester');
const recordUnitInput = document.getElementById('record-unit');
const recordAssessmentTypeInput = document.getElementById('record-assessment-type');
const recordAssessmentTitleInput = document.getElementById('record-assessment-title');
const recordAssessmentStatusInput = document.getElementById('record-assessment-status');
const recordMarkInput = document.getElementById('record-mark');
const recordOutOfInput = document.getElementById('record-out-of');
const assessmentCsvInput = document.getElementById('assessment-csv-file');
const assessmentCsvPreview = document.getElementById('assessment-import-preview');
const assessmentCsvMessage = document.getElementById('assessment-import-message');
const assessmentCsvIssues = document.getElementById('assessment-import-issues');
const importAssessmentCsvButton = document.getElementById('import-assessment-csv');
const downloadAssessmentTemplateButton = document.getElementById('download-assessment-template');
const lecturerProfileForm = document.getElementById('lecturer-profile-form');
const lecturerProfileNameInput = document.getElementById('lecturer-profile-name');
const lecturerProfileStaffIdInput = document.getElementById('lecturer-profile-staff-id');
const lecturerProfileEmailInput = document.getElementById('lecturer-profile-email');
const lecturerProfilePasswordInput = document.getElementById('lecturer-profile-password');
const lecturerProfileUnitInput = document.getElementById('lecturer-profile-unit');
const lecturerAccountStatus = document.getElementById('lecturer-account-status');
const lecturerCreateAccountButton = document.getElementById('lecturer-create-account');
const lecturerSignInButton = document.getElementById('lecturer-sign-in');
const lecturerSaveProfileButton = document.getElementById('lecturer-save-profile');
const lecturerSidebarAvatar = document.getElementById('lecturer-sidebar-avatar');
const lecturerSidebarName = document.getElementById('lecturer-sidebar-name');
const lecturerSidebarMeta = document.getElementById('lecturer-sidebar-meta');
const lecturerSignOutButton = document.getElementById('lecturer-sign-out');
const lecturerAlertForm = document.getElementById('lecturer-alert-form');
const alertUnitCodeInput = document.getElementById('alert-unit-code');
const alertMessageInput = document.getElementById('alert-message');
const alertUrgentInput = document.getElementById('alert-urgent');
const alertPinInput = document.getElementById('alert-pin');
const lecturerQuestionsList = document.getElementById('lecturer-questions-list');
const lecturerQuestionsStatus = document.getElementById('lecturer-questions-status');
const assessmentUnits = ['MATH111', 'MATH112', 'COMP111', 'COMP112', 'PHY111', 'STAT111', 'SHUM111', 'PHY PRAC'];
let toastTimer;
let studentFlags = [];
let studentFlagsLoadError = false;
let matchedStudentProfile = null;
let studentProfileLookupRequest = 0;
let signedInLecturer = null;
let lecturerAuthInitialized = false;
let creatingLecturerAccount = false;
let lecturerIsAuthorized = false;
let lecturerQuestionsUnsubscribe = null;
let lecturerAssessmentRecords = [];
let lecturerAssessmentRecordsLoadError = false;
let lecturerUnitProgressRecords = [];
let lecturerUnitProgressLoadError = false;
let assessmentImportRows = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}
if (!signedInLecturer || !lecturerIsAuthorized) {
  studentProfileLookupMessage.textContent = 'Sign in with an administrator-approved lecturer account to search student profiles.';
  return;
}

function getLecturerInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase() || 'LW';
}

function readLecturerProfile() {
  const stored = window.localStorage.getItem(lecturerProfileStorageKey);
  if (!stored) return null;
  const profile = JSON.parse(stored);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new TypeError('Saved lecturer profile has an unexpected format.');
  }
  return profile;
}

async function loadLecturerProfileFromCloud(user) {
  const firebase = window.SomalinkFirebase;
  if (!firebase || !user) return;
  try {
    const fs = firebase.firestore;
    const snapshot = await fs.getDoc(fs.doc(firebase.db, 'lecturerProfiles', user.uid));
    if (!firebase.auth.currentUser || firebase.auth.currentUser.uid !== user.uid || !snapshot.exists()) return;
    const profile = snapshot.data();
    if (profile.ownerUid !== user.uid) {
      throw new TypeError('The saved lecturer profile owner does not match the signed-in account.');
    }
    applyLecturerProfile(profile);
    try {
      window.localStorage.setItem(lecturerProfileStorageKey, JSON.stringify(profile));
    } catch (error) {
      console.warn('Lecturer profile restored, but local caching failed.', error);
    }
    showToast(`Welcome back, ${profile.name || user.email}. Your profile was restored.`);
  } catch (error) {
    console.error('Could not restore lecturer profile from Firebase.', error);
    showToast('Could not restore lecturer profile. Check connection and Firestore rules.');
  }
}

function applyLecturerProfile(profile) {
  if (!profile) {
    lecturerAccountStatus.textContent = 'NOT SIGNED IN';
    lecturerSidebarName.textContent = 'Lecturer account';
    lecturerSidebarMeta.textContent = 'Not signed in';
    lecturerSidebarAvatar.textContent = 'LW';
    lecturerSignOutButton.hidden = true;
    lecturerSaveProfileButton.disabled = true;
    return;
  }

  lecturerProfileNameInput.value = typeof profile.name === 'string' ? profile.name : '';
  lecturerProfileStaffIdInput.value = typeof profile.staffId === 'string' ? profile.staffId : '';
  lecturerProfileEmailInput.value = typeof profile.email === 'string' ? profile.email : '';
  if (Array.from(lecturerProfileUnitInput.options).some((option) => option.value === profile.unit)) {
    lecturerProfileUnitInput.value = profile.unit;
  }
  lecturerAccountStatus.textContent = signedInLecturer ? 'SIGNED IN' : 'SIGN IN TO SYNC';
  lecturerSidebarName.textContent = profile.name || 'Lecturer account';
  lecturerSidebarMeta.textContent = `${profile.staffId || 'Staff number not set'} · ${profile.unit || 'Unit not set'}`;
  lecturerSidebarAvatar.textContent = getLecturerInitials(profile.name || '');
  lecturerSignOutButton.hidden = !signedInLecturer;
  lecturerSaveProfileButton.disabled = !signedInLecturer;

  if (profile.unit) {
    if (Array.from(progressUnitInput.options).some((option) => option.value === profile.unit)) {
      progressUnitInput.value = profile.unit;
    }
    if (Array.from(recordUnitInput.options).some((option) => option.value === profile.unit)) {
      recordUnitInput.value = profile.unit;
    }
  }

  [
    progressLecturerInput,
    recordLecturerInput,
    document.getElementById('flag-lecturer'),
    document.getElementById('lesson-lecturer'),
  ].forEach((input) => {
    if (input && !input.value) input.value = profile.name || '';
  });

  lecturerQuestionsList.addEventListener('submit', async (event) => {
    const form = event.target.closest('.lecturer-question-reply');
    if (!form) return;
    event.preventDefault();
    if (!signedInLecturer || !lecturerIsAuthorized) {
      showToast('Only an approved lecturer can reply to student questions.');
      return;
    }
    const answer = form.querySelector('textarea').value.trim();
    if (!answer) return;
    const firebase = window.SomalinkFirebase;
    try {
      const fs = firebase.firestore;
      await fs.updateDoc(fs.doc(firebase.db, 'unitQuestions', form.dataset.questionId), {
        answer,
        answeredBy: lecturerProfileNameInput.value.trim() || signedInLecturer.displayName || 'Lecturer',
        answeredByUid: signedInLecturer.uid,
        answeredAt: fs.serverTimestamp(),
      });
      showToast('Your reply was shared with the student and class.');
    } catch (error) {
      console.error('Could not send lecturer reply to student question.', error);
      showToast('Reply was not sent. Check your connection and Firestore rules.');
    }
  });
}

function showLecturerAuthError(error) {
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

function stopLecturerQuestionFeed() {
  if (lecturerQuestionsUnsubscribe) lecturerQuestionsUnsubscribe();
  lecturerQuestionsUnsubscribe = null;
}

function renderLecturerQuestions(snapshot) {
  lecturerQuestionsList.replaceChildren();
  if (snapshot.empty) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No student questions yet.';
    lecturerQuestionsList.append(empty);
    return;
  }
  snapshot.forEach((questionDocument) => {
    const question = questionDocument.data();
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    title.textContent = `${question.unit || 'Unit'} · ${question.topic || 'Question'}`;
    const text = document.createElement('span');
    text.textContent = `${question.text || ''} · ${question.authorName || 'Student'}`;
    copy.append(title, text);

    const form = document.createElement('form');
    form.className = 'flag-form lecturer-question-reply';
    form.dataset.questionId = questionDocument.id;
    const label = document.createElement('label');
    const answerId = `lecturer-answer-${questionDocument.id}`;
    label.htmlFor = answerId;
    label.textContent = 'Lecturer reply';
    const answer = document.createElement('textarea');
    answer.id = answerId;
    answer.maxLength = 280;
    answer.required = true;
    answer.placeholder = 'Write a reply visible to signed-in students';
    answer.value = typeof question.answer === 'string' ? question.answer : '';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'button button-secondary';
    submit.textContent = question.answer ? 'Update reply' : 'Send reply';
    form.append(label, answer, submit);
    item.append(copy, form);
    lecturerQuestionsList.append(item);
  });
}

function startLecturerQuestionFeed(firebase) {
  stopLecturerQuestionFeed();
  lecturerQuestionsList.replaceChildren();
  if (!signedInLecturer || !lecturerIsAuthorized) {
    lecturerQuestionsStatus.hidden = false;
    lecturerQuestionsStatus.textContent = signedInLecturer
      ? 'Your account is awaiting administrator approval before accessing student questions.'
      : 'Sign in with an administrator-approved lecturer account to receive and answer student questions.';
    return;
  }
  lecturerQuestionsStatus.hidden = true;
  const fs = firebase.firestore;
  const questionsQuery = fs.query(
    fs.collection(firebase.db, 'unitQuestions'),
    fs.orderBy('createdAt', 'desc'),
    fs.limit(50),
  );
  lecturerQuestionsUnsubscribe = fs.onSnapshot(questionsQuery, renderLecturerQuestions, (error) => {
    console.error('Could not load student questions for the lecturer.', error);
    lecturerQuestionsStatus.hidden = false;
    lecturerQuestionsStatus.textContent = 'Could not load questions. Check your connection and Firestore rules.';
  });
}

function initializeLecturerAuthentication(firebase) {
  if (lecturerAuthInitialized) return;
  lecturerAuthInitialized = true;
  firebase.authApi.onAuthStateChanged(firebase.auth, (user) => {
    const previousUser = signedInLecturer;
    signedInLecturer = user;
    lecturerProfileEmailInput.readOnly = Boolean(user);
    lecturerCreateAccountButton.hidden = Boolean(user);
    lecturerSignInButton.hidden = Boolean(user);
    lecturerSignOutButton.hidden = !user;
    lecturerSaveProfileButton.disabled = !user;
    lecturerAccountStatus.textContent = user ? 'SIGNED IN' : 'NOT SIGNED IN';
    if (user) {
      if (!creatingLecturerAccount) {
        let cachedProfile = null;
        try {
          cachedProfile = readLecturerProfile();
        } catch (error) {
          console.warn('Could not inspect the cached lecturer profile.', error);
        }
        if (!cachedProfile || cachedProfile.email !== (user.email || '').toLocaleLowerCase()) {
          lecturerProfileNameInput.value = '';
          lecturerProfileStaffIdInput.value = '';
          lecturerProfileUnitInput.value = '';
        }
      }
      creatingLecturerAccount = false;
      lecturerProfileEmailInput.value = user.email || '';
      lecturerProfilePasswordInput.value = '';
      loadLecturerProfileFromCloud(user);
      lecturerIsAuthorized = false;
      lecturerQuestionsStatus.hidden = false;
      lecturerQuestionsStatus.textContent = 'Checking lecturer access…';
      const fs = firebase.firestore;
      fs.getDoc(fs.doc(firebase.db, 'authorizedLecturers', user.uid))
        .then((snapshot) => {
          if (!firebase.auth.currentUser || firebase.auth.currentUser.uid !== user.uid) return;
          lecturerIsAuthorized = snapshot.exists();
          startLecturerQuestionFeed(firebase);
          renderStudentProfileLookup();
        })
        .catch((error) => {
          console.error('Could not verify lecturer approval.', error);
          lecturerQuestionsStatus.hidden = false;
          lecturerQuestionsStatus.textContent = 'Could not verify lecturer access. Check Firebase rules and try again.';
          stopLecturerQuestionFeed();
        });
      renderStudentProfileLookup();
      return;
    }
    lecturerIsAuthorized = false;
    stopLecturerQuestionFeed();
    lecturerProfilePasswordInput.value = '';
    lecturerAccountStatus.textContent = 'NOT SIGNED IN';
    lecturerSidebarMeta.textContent = previousUser ? 'Signed out · profile retained' : 'Not signed in';
    lecturerSignOutButton.hidden = true;
    lecturerSaveProfileButton.disabled = true;
    if (previousUser) {
      applyLecturerProfile({
        name: lecturerProfileNameInput.value,
        staffId: lecturerProfileStaffIdInput.value,
        email: lecturerProfileEmailInput.value,
        unit: lecturerProfileUnitInput.value,
      });
      lecturerAccountStatus.textContent = 'NOT SIGNED IN';
      lecturerSidebarMeta.textContent = 'Signed out · profile retained';
    }
    startLecturerQuestionFeed(firebase);
  });
}

try {
  const savedLecturerProfile = readLecturerProfile();
  if (savedLecturerProfile) {
    lecturerProfileNameInput.value = savedLecturerProfile.name || '';
    lecturerProfileStaffIdInput.value = savedLecturerProfile.staffId || '';
    lecturerProfileEmailInput.value = savedLecturerProfile.email || '';
    if (Array.from(lecturerProfileUnitInput.options).some((option) => option.value === savedLecturerProfile.unit)) {
      lecturerProfileUnitInput.value = savedLecturerProfile.unit;
    }
    applyLecturerProfile(savedLecturerProfile);
  } else {
    applyLecturerProfile(null);
  }
} catch (error) {
  console.error('Could not load the saved lecturer profile.', error);
  applyLecturerProfile(null);
  showToast('Saved lecturer profile could not be loaded.');
}

window.addEventListener('somalink-firebase-ready', () => {
  initializeLecturerAuthentication(window.SomalinkFirebase);
});
if (window.SomalinkFirebase) initializeLecturerAuthentication(window.SomalinkFirebase);

async function saveLecturerProfile(profile, user) {
  const firebase = window.SomalinkFirebase;
  if (!firebase || !user) throw new Error('Sign in before saving a lecturer profile.');
  const fs = firebase.firestore;
  await fs.setDoc(fs.doc(firebase.db, 'lecturerProfiles', user.uid), {
    ...profile,
    ownerUid: user.uid,
    updatedAt: fs.serverTimestamp(),
  });
  applyLecturerProfile({ ...profile, ownerUid: user.uid });
  try {
    window.localStorage.setItem(lecturerProfileStorageKey, JSON.stringify({ ...profile, ownerUid: user.uid }));
  } catch (error) {
    console.warn('Lecturer profile saved to Firebase, but local caching failed.', error);
  }
}

async function createLecturerAccount() {
  const firebase = window.SomalinkFirebase;
  const email = lecturerProfileEmailInput.value.trim().toLocaleLowerCase();
  const password = lecturerProfilePasswordInput.value;
  const profile = {
    name: lecturerProfileNameInput.value.trim(),
    staffId: lecturerProfileStaffIdInput.value.trim().toLocaleUpperCase(),
    email,
    unit: lecturerProfileUnitInput.value,
  };
  if (!firebase || !lecturerProfileEmailInput.checkValidity() || password.length < 6
      || !profile.name || !profile.staffId || !profile.unit) {
    showToast('Complete your name, staff number, unit, university email, and a password of at least 6 characters.');
    return;
  }
  try {
    await firebase.authReady;
    creatingLecturerAccount = true;
    const credential = await firebase.authApi.createUserWithEmailAndPassword(firebase.auth, email, password);
    await firebase.authApi.updateProfile(credential.user, { displayName: profile.name });
    signedInLecturer = credential.user;
    await saveLecturerProfile(profile, credential.user);
    showToast('Lecturer account created and profile saved.');
  } catch (error) {
    creatingLecturerAccount = false;
    console.error('Could not create lecturer account.', error);
    showLecturerAuthError(error);
  }
}

async function signInLecturer() {
  const firebase = window.SomalinkFirebase;
  const email = lecturerProfileEmailInput.value.trim().toLocaleLowerCase();
  const password = lecturerProfilePasswordInput.value;
  if (!firebase || !lecturerProfileEmailInput.checkValidity() || !password) {
    showToast('Enter your university email and password.');
    return;
  }
  try {
    await firebase.authReady;
    await firebase.authApi.signInWithEmailAndPassword(firebase.auth, email, password);
  } catch (error) {
    console.error('Could not sign in lecturer account.', error);
    showLecturerAuthError(error);
  }
}

lecturerCreateAccountButton.addEventListener('click', createLecturerAccount);
lecturerSignInButton.addEventListener('click', signInLecturer);

lecturerProfileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!signedInLecturer) {
    showToast('Create an account or sign in before saving your lecturer profile.');
    return;
  }
  const profile = {
    name: lecturerProfileNameInput.value.trim(),
    staffId: lecturerProfileStaffIdInput.value.trim().toLocaleUpperCase(),
    email: lecturerProfileEmailInput.value.trim().toLocaleLowerCase(),
    unit: lecturerProfileUnitInput.value,
  };
  if (!profile.name || !profile.staffId || !profile.email || !profile.unit) {
    showToast('Complete all lecturer profile fields.');
    return;
  }
  if (profile.email !== (signedInLecturer.email || '').toLocaleLowerCase()) {
    showToast('Profile email must match the signed-in account. Sign in with the correct email.');
    return;
  }
  try {
    await saveLecturerProfile(profile, signedInLecturer);
  } catch (error) {
    console.error('Could not save lecturer profile to Firebase.', error);
    showToast('Profile was not saved. Check your connection and Firestore owner rules.');
    return;
  }
  showToast(`Lecturer profile saved for ${profile.name}.`);
});

lecturerSignOutButton.addEventListener('click', async () => {
  const firebase = window.SomalinkFirebase;
  if (!firebase) return;
  try {
    await firebase.authReady;
    await firebase.authApi.signOut(firebase.auth);
    showToast('Signed out. Your saved lecturer profile remains in your account.');
  } catch (error) {
    console.error('Could not sign out lecturer account.', error);
    showToast('Could not sign out. Try again.');
  }
});

lecturerAlertForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!signedInLecturer || !lecturerIsAuthorized) {
    showToast('Sign in with an approved lecturer account before publishing alerts.');
    return;
  }
  const unitCode = alertUnitCodeInput.value.trim().toLocaleUpperCase();
  const message = alertMessageInput.value.trim();
  if (alertPinInput.value !== '2027') {
    alertPinInput.value = '';
    alertPinInput.focus();
    showToast('Incorrect lecturer PIN. Alert not published.');
    return;
  }
  if (!unitCode || !message) {
    showToast('Enter a unit code and alert message.');
    return;
  }

  try {
    const firebase = window.SomalinkFirebase;
    if (!firebase) throw new Error('Firebase is not connected.');
    const fs = firebase.firestore;
    await fs.addDoc(fs.collection(firebase.db, 'alerts'), {
      unitCode,
      message,
      urgent: alertUrgentInput.checked,
      authorUid: signedInLecturer.uid,
      authorName: lecturerProfileNameInput.value.trim() || signedInLecturer.displayName || 'Lecturer',
      createdAt: fs.serverTimestamp(),
    });
    lecturerAlertForm.reset();
    showToast(`${unitCode} alert published to students.`);
  } catch (error) {
    console.error('Could not publish the lecturer alert.', error);
    showToast('Could not publish this alert. Check your connection and Firestore rules.');
  }
});

function readStudentProfile() {
  const stored = window.localStorage.getItem(studentProfileStorageKey);
  if (!stored) return null;
  if (!stored.trim().startsWith('{')) return { studentId: stored };
  const profile = JSON.parse(stored);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new TypeError('Saved student profile has an unexpected format.');
  }
  return profile;
}

function getStudentInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase() || 'S';
}

async function renderStudentProfileLookup() {
  matchedStudentProfile = null;
  studentProfileLookup.hidden = true;
  studentProfileLookupMessage.hidden = false;
  const studentId = flagStudentIdInput.value.trim().toLocaleUpperCase();
  const requestId = ++studentProfileLookupRequest;
  if (!studentId) {
    studentProfileLookupMessage.textContent = 'Enter a student number to look up a saved profile in this browser.';
    return;
  }

  let profile;
  try {
    profile = readStudentProfile();
  } catch (error) {
    console.error('Could not read the student profile for lecturer lookup.', error);
    studentProfileLookupMessage.textContent = 'The saved student profile could not be read from this browser.';
    return;
  }
  if (!profile || typeof profile.studentId !== 'string' || profile.studentId.trim().toLocaleUpperCase() !== studentId) {
    try {
      const firebase = window.SomalinkFirebase;
      if (firebase && signedInLecturer && lecturerIsAuthorized) {
        const fs = firebase.firestore;
        const profileQuery = fs.query(
          fs.collection(firebase.db, 'studentProfiles'),
          fs.where('studentId', '==', studentId),
        );
        const snapshot = await fs.getDocs(profileQuery);
        if (requestId !== studentProfileLookupRequest) return;
        const matchingDocument = snapshot.docs.find((item) => {
          const itemProfile = item.data();
          return typeof itemProfile.studentId === 'string'
            && itemProfile.studentId.trim().toLocaleUpperCase() === studentId;
        });
        profile = matchingDocument ? matchingDocument.data() : null;
      } else {
        studentProfileLookupMessage.textContent = 'Sign in with your lecturer account to search student profiles across devices.';
        return;
      }
    } catch (error) {
      console.error('Could not load the student profile from Firebase.', error);
      if (requestId === studentProfileLookupRequest) {
        studentProfileLookupMessage.textContent = 'Cloud profile lookup failed. Check your connection and Firestore access rules.';
      }
      return;
    }
    if (!profile || typeof profile.studentId !== 'string' || profile.studentId.trim().toLocaleUpperCase() !== studentId) {
      studentProfileLookupMessage.textContent = 'No saved profile matches this student number. The student can save their profile from another phone using the same student number.';
      return;
    }
  }
  if (requestId !== studentProfileLookupRequest) return;
  const hasPicture = typeof profile.profilePicture === 'string'
    && (/^data:image\/(?:jpeg|png|webp);base64,/.test(profile.profilePicture)
      || /^https:\/\/firebasestorage\.googleapis\.com\//.test(profile.profilePicture));
  if (typeof profile.fullName !== 'string' || !profile.fullName
      || typeof profile.universityEmail !== 'string' || !profile.universityEmail || !hasPicture) {
    studentProfileLookupMessage.textContent = 'This student profile is incomplete. Ask the student to add their name, university email, and profile photo.';
    return;
  }

  matchedStudentProfile = profile;
  studentProfileLookup.hidden = false;
  studentProfileLookupMessage.hidden = true;
  studentLookupName.textContent = profile.fullName;
  const groupCode = campusData.normalizeGroupCode(profile.group);
  const groupLabel = groupCode === 'all' ? 'Group not set' : `Group ${groupCode}`;
  studentLookupMeta.textContent = `${profile.course || 'Course not set'} · Year ${profile.year || 'not set'} · ${groupLabel}${profile.semester ? ` · ${profile.semester}` : ''}${profile.campus ? ` · ${profile.campus}` : ''}`;
  studentLookupEmail.textContent = profile.universityEmail;
  studentLookupAlternateEmail.textContent = profile.alternateEmail || '';
  studentLookupAlternateEmail.hidden = !profile.alternateEmail;
  studentLookupAvatar.replaceChildren();
  const image = document.createElement('img');
  image.src = profile.profilePicture;
  image.alt = `${profile.fullName} profile photo`;
  studentLookupAvatar.append(image);
}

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
    && (flag.assessmentType === undefined || typeof flag.assessmentType === 'string')
    && (flag.assessmentStatus === undefined || typeof flag.assessmentStatus === 'string')
    && (flag.mark === undefined || flag.mark === null || Number.isFinite(flag.mark))
    && (flag.outOf === undefined || flag.outOf === null || Number.isFinite(flag.outOf))
    && typeof flag.createdAt === 'string'
    && !Number.isNaN(Date.parse(flag.createdAt))
    && typeof flag.read === 'boolean';
  if (!Array.isArray(flags) || !flags.every(validFlag)) {
    throw new TypeError('Saved student follow-ups have an unexpected format.');
  }
  return flags;
}

function loadStudentFlags() {
  try {
    studentFlags = readStudentFlags();
    studentFlagsLoadError = false;
    studentFlagError.hidden = true;
  } catch (error) {
    studentFlagsLoadError = true;
    studentFlagError.hidden = false;
    console.error('Could not load student follow-ups.', error);
  }
  studentFlagForm.querySelectorAll('input, select, textarea, button').forEach((control) => {
    control.disabled = studentFlagsLoadError;
  });
  return !studentFlagsLoadError;
}

function saveStudentFlags(nextFlags) {
  try {
    window.localStorage.setItem(studentFlagsStorageKey, JSON.stringify(nextFlags));
    studentFlags = nextFlags;
    return true;
  } catch (error) {
    console.error('Could not save student follow-ups.', error);
    showToast('Unable to save this student follow-up in this browser.');
    return false;
  }
}

function renderStudentFlags() {
  const flags = [...studentFlags].sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  studentFlagCount.textContent = `${flags.length} ${flags.length === 1 ? 'alert' : 'alerts'}`;
  studentFlagList.replaceChildren();
  if (flags.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No student follow-ups have been sent.';
    studentFlagList.append(empty);
    return;
  }

  flags.forEach((flag) => {
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    const assessmentTitle = flag.assessmentType ? ` · ${flag.assessmentType}` : '';
    title.textContent = `${flag.studentName ? `${flag.studentName} · ` : ''}${flag.studentId} · ${flag.reason}${flag.unit ? ` · ${flag.unit}` : ''}${assessmentTitle}`;
    const message = document.createElement('small');
    message.textContent = flag.details;
    if (flag.assessmentStatus === 'received' && flag.mark !== null && flag.outOf !== null) {
      const mark = document.createElement('small');
      mark.textContent = `Lecturer-recorded mark: ${flag.mark} / ${flag.outOf}`;
      copy.append(mark);
    } else if (flag.assessmentStatus === 'awaiting') {
      const waiting = document.createElement('small');
      waiting.textContent = 'Lecturer status: mark missing';
      copy.append(waiting);
    } else if (flag.assessmentStatus === 'missed') {
      const missed = document.createElement('small');
      missed.textContent = 'Lecturer status: missed assessment';
      copy.append(missed);
    }
    const meta = document.createElement('small');
    meta.textContent = `${flag.course}, Year ${flag.year} · ${flag.lecturer} · ${new Date(flag.createdAt).toLocaleString()}`;
    copy.append(title, message, meta);
    if (flag.studentEmail) {
      const email = document.createElement('small');
      email.textContent = `Student email: ${flag.studentEmail}`;
      copy.append(email);
    }
    const remove = document.createElement('button');
    remove.className = 'assessment-delete';
    remove.type = 'button';
    remove.dataset.removeStudentFlag = flag.id;
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove follow-up for ${flag.studentId}`);
    item.append(copy, remove);
    studentFlagList.append(item);
  });
}

function readLecturerAssessmentRecords() {
  const stored = window.localStorage.getItem(assessmentRecordsStorageKey);
  if (!stored) return [];
  const records = JSON.parse(stored);
  const validRecord = (record) => record
    && typeof record.id === 'string'
    && (record.studentId === undefined || typeof record.studentId === 'string')
    && [1, 2, 3, 4].includes(Number(record.year))
    && (record.semester === undefined || [1, 2].includes(Number(record.semester)))
    && assessmentUnits.includes(record.unit)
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

function renderLecturerAssessmentRecords() {
  const records = [...lecturerAssessmentRecords]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  assessmentRecordCount.textContent = `${records.length} ${records.length === 1 ? 'record' : 'records'}`;
  assessmentRecordList.replaceChildren();
  if (records.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No assessment records have been uploaded.';
    assessmentRecordList.append(empty);
    return;
  }
  records.slice(0, 10).forEach((record) => {
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    const semester = record.semester === undefined ? 'Semester not recorded' : `Semester ${record.semester}`;
    title.textContent = `${record.studentId} · Year ${record.year} · ${semester} · ${record.unit} · ${record.assessmentType}: ${record.title}`;
    const status = document.createElement('span');
    status.className = `assessment-record-status${record.status === 'received' ? ' is-received' : record.status === 'missed' ? ' is-missed' : ''}`;
    status.textContent = record.status === 'received' ? 'Mark received' : record.status === 'missed' ? 'MISSED' : 'Mark missing';
    copy.append(title, status);
    if (record.status === 'received' && record.mark !== null && record.outOf !== null) {
      const mark = document.createElement('small');
      mark.textContent = `Mark: ${record.mark} / ${record.outOf}`;
      copy.append(mark);
    }
    const meta = document.createElement('small');
    meta.textContent = `${record.lecturer} · ${new Date(record.createdAt).toLocaleString()}`;
    copy.append(meta);
    item.append(copy);
    assessmentRecordList.append(item);
  });
}

function readLecturerUnitProgress() {
  const stored = window.localStorage.getItem(unitProgressStorageKey);
  if (!stored) return [];
  const records = JSON.parse(stored);
  const validRecord = (record) => record
    && typeof record.id === 'string'
    && typeof record.studentId === 'string'
    && ['BSc Computer Science', 'BSc Mathematics', 'BSc Education'].includes(record.course)
    && [1, 2, 3, 4].includes(Number(record.year))
    && [1, 2].includes(Number(record.semester))
    && assessmentUnits.includes(record.unit)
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

function renderLecturerUnitProgress() {
  const records = [...lecturerUnitProgressRecords]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  unitProgressCount.textContent = `${records.length} ${records.length === 1 ? 'entry' : 'entries'}`;
  unitProgressList.replaceChildren();
  if (records.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No unit progress has been recorded.';
    unitProgressList.append(empty);
    return;
  }
  records.slice(0, 10).forEach((record) => {
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    title.textContent = `${record.course} · Year ${record.year}, Semester ${record.semester} · ${record.unit}`;
    const coverage = document.createElement('span');
    coverage.className = 'assessment-record-status is-received';
    coverage.textContent = `Scale ${record.scale}/10 · ${record.scale * 10}%`;
    const meta = document.createElement('small');
    meta.textContent = `${record.lecturer} · ${new Date(record.createdAt).toLocaleString()}`;
    copy.append(title, coverage, meta);
    item.append(copy);
    unitProgressList.append(item);
  });
}

function loadLecturerUnitProgress() {
  try {
    lecturerUnitProgressRecords = readLecturerUnitProgress();
    lecturerUnitProgressLoadError = false;
    unitProgressError.hidden = true;
  } catch (error) {
    lecturerUnitProgressLoadError = true;
    unitProgressError.hidden = false;
    console.error('Could not load lecturer unit progress.', error);
  }
  unitProgressForm.querySelectorAll('input, select, button').forEach((control) => {
    control.disabled = lecturerUnitProgressLoadError;
  });
  renderLecturerUnitProgress();
  return !lecturerUnitProgressLoadError;
}

function loadLecturerAssessmentRecords() {
  try {
    lecturerAssessmentRecords = readLecturerAssessmentRecords();
    lecturerAssessmentRecordsLoadError = false;
    assessmentRecordError.hidden = true;
  } catch (error) {
    lecturerAssessmentRecordsLoadError = true;
    assessmentRecordError.hidden = false;
    console.error('Could not load lecturer assessment records.', error);
  }
  assessmentRecordForm.querySelectorAll('input, select, button').forEach((control) => {
    control.disabled = lecturerAssessmentRecordsLoadError
      || (control === importAssessmentCsvButton && !assessmentImportRows);
  });
  renderLecturerAssessmentRecords();
  return !lecturerAssessmentRecordsLoadError;
}

function updateAssessmentMarkFields() {
  const isReceived = recordAssessmentStatusInput.value === 'received';
  recordMarkInput.required = isReceived;
  recordOutOfInput.required = isReceived;
  recordMarkInput.disabled = !isReceived;
  recordOutOfInput.disabled = !isReceived;
}

function getAssessmentEntryMetadata() {
  return {
    lecturer: recordLecturerInput.value.trim(),
    year: Number(recordYearInput.value),
    semester: Number(recordSemesterInput.value),
    unit: recordUnitInput.value,
    assessmentType: recordAssessmentTypeInput.value,
    title: recordAssessmentTitleInput.value.trim(),
  };
}

function validateAssessmentEntryMetadata() {
  const fields = [
    recordLecturerInput,
    recordYearInput,
    recordSemesterInput,
    recordUnitInput,
    recordAssessmentTypeInput,
    recordAssessmentTitleInput,
  ];
  const invalidField = fields.find((field) => !field.checkValidity());
  if (invalidField) {
    invalidField.reportValidity();
    return false;
  }
  return true;
}

function loadAssessmentEntryPreferences() {
  const stored = window.localStorage.getItem(assessmentEntryPreferencesStorageKey);
  if (!stored) return;
  try {
    const preferences = JSON.parse(stored);
    if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) {
      throw new TypeError('Saved assessment entry defaults have an unexpected format.');
    }
    if (typeof preferences.lecturer === 'string') recordLecturerInput.value = preferences.lecturer;
    if (['1', '2', '3', '4'].includes(String(preferences.year))) recordYearInput.value = String(preferences.year);
    if (['1', '2'].includes(String(preferences.semester))) recordSemesterInput.value = String(preferences.semester);
    if (assessmentUnits.includes(preferences.unit)) recordUnitInput.value = preferences.unit;
    if (['CAT', 'Exam'].includes(preferences.assessmentType)) recordAssessmentTypeInput.value = preferences.assessmentType;
  } catch (error) {
    console.error('Could not load assessment entry defaults.', error);
    showToast('Saved lecturer defaults could not be loaded.');
  }
}

function saveAssessmentEntryPreferences() {
  const { lecturer, year, semester, unit, assessmentType } = getAssessmentEntryMetadata();
  try {
    window.localStorage.setItem(assessmentEntryPreferencesStorageKey, JSON.stringify({
      lecturer,
      year,
      semester,
      unit,
      assessmentType,
    }));
  } catch (error) {
    console.error('Could not save assessment entry defaults.', error);
    showToast('Could not save lecturer defaults in this browser.');
  }
}

function renderAssessmentCsvPreview(message, issues = [], isError = false) {
  assessmentCsvPreview.hidden = false;
  assessmentCsvPreview.classList.toggle('is-error', isError);
  assessmentCsvMessage.textContent = message;
  assessmentCsvIssues.replaceChildren();
  issues.slice(0, 8).forEach((issue) => {
    const item = document.createElement('li');
    item.textContent = issue;
    assessmentCsvIssues.append(item);
  });
  if (issues.length > 8) {
    const item = document.createElement('li');
    item.textContent = `And ${issues.length - 8} more issue${issues.length - 8 === 1 ? '' : 's'}.`;
    assessmentCsvIssues.append(item);
  }
}

function clearAssessmentCsvPreview() {
  assessmentImportRows = null;
  assessmentCsvPreview.hidden = true;
  assessmentCsvPreview.classList.remove('is-error');
  assessmentCsvMessage.textContent = '';
  assessmentCsvIssues.replaceChildren();
  importAssessmentCsvButton.disabled = true;
}

async function previewAssessmentCsv() {
  const file = assessmentCsvInput.files[0];
  clearAssessmentCsvPreview();
  if (!file) return;
  try {
    const result = campusData.parseAssessmentResultsCsv(await file.text());
    if (result.errors.length > 0) {
      renderAssessmentCsvPreview(`Fix ${result.errors.length} issue${result.errors.length === 1 ? '' : 's'} in the CSV before importing.`, result.errors, true);
      return;
    }
    assessmentImportRows = result.records;
    const examples = result.records.slice(0, 5).map((record) => (
      record.status === 'received'
        ? `${record.studentId}: ${record.mark} / ${record.outOf}`
        : `${record.studentId}: ${record.status}`
    ));
    renderAssessmentCsvPreview(
      `${result.records.length} student result${result.records.length === 1 ? '' : 's'} ready to import.`,
      examples
    );
    importAssessmentCsvButton.disabled = false;
  } catch (error) {
    console.error('Could not read the selected assessment CSV.', error);
    renderAssessmentCsvPreview(error instanceof Error ? error.message : 'Could not read this CSV file.', [], true);
  }
}

function downloadAssessmentCsvTemplate() {
  const template = new Blob(['StudentNumber,Mark,OutOf,Status\r\n'], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(template);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'somalink-assessment-results-template.csv';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isSameAssessmentResult(record, metadata, studentId) {
  return record.studentId.toLocaleUpperCase() === studentId
    && Number(record.year) === metadata.year
    && Number(record.semester) === metadata.semester
    && record.unit === metadata.unit
    && record.assessmentType === metadata.assessmentType
    && record.title === metadata.title;
}

recordAssessmentStatusInput.addEventListener('change', updateAssessmentMarkFields);
loadAssessmentEntryPreferences();
[
  recordLecturerInput,
  recordYearInput,
  recordSemesterInput,
  recordUnitInput,
  recordAssessmentTypeInput,
].forEach((field) => field.addEventListener('change', saveAssessmentEntryPreferences));
recordLecturerInput.addEventListener('blur', saveAssessmentEntryPreferences);
assessmentCsvInput.addEventListener('change', previewAssessmentCsv);
downloadAssessmentTemplateButton.addEventListener('click', downloadAssessmentCsvTemplate);
updateAssessmentMarkFields();
loadLecturerAssessmentRecords();

assessmentRecordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!loadLecturerAssessmentRecords()) return;
  if (!validateAssessmentEntryMetadata()) return;
  const status = recordAssessmentStatusInput.value;
  const mark = status === 'received' ? Number(recordMarkInput.value) : null;
  const outOf = status === 'received' ? Number(recordOutOfInput.value) : null;
  if (status === 'received' && (!Number.isFinite(mark) || !Number.isFinite(outOf) || outOf <= 0 || mark < 0 || mark > outOf)) {
    recordMarkInput.setCustomValidity(mark > outOf ? 'Mark cannot be greater than the total.' : '');
    recordOutOfInput.setCustomValidity(outOf <= 0 ? 'Enter a total greater than zero.' : '');
    assessmentRecordForm.reportValidity();
    recordMarkInput.setCustomValidity('');
    recordOutOfInput.setCustomValidity('');
    return;
  }
  const metadata = getAssessmentEntryMetadata();
  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    studentId: recordStudentIdInput.value.trim().toLocaleUpperCase(),
    ...metadata,
    status,
    mark,
    outOf,
    createdAt: new Date().toISOString()
  };
  const updatedRecords = [...lecturerAssessmentRecords, record];
  try {
    window.localStorage.setItem(assessmentRecordsStorageKey, JSON.stringify(updatedRecords));
  } catch (error) {
    console.error('Could not save lecturer assessment record.', error);
    showToast('Unable to save this assessment record in this browser.');
    return;
  }
  lecturerAssessmentRecords = updatedRecords;
  saveAssessmentEntryPreferences();
  recordStudentIdInput.value = '';
  recordMarkInput.value = '';
  recordOutOfInput.value = '';
  recordAssessmentStatusInput.value = 'received';
  updateAssessmentMarkFields();
  renderLecturerAssessmentRecords();
  showToast('Assessment result saved.');
});

importAssessmentCsvButton.addEventListener('click', () => {
  if (!loadLecturerAssessmentRecords() || !validateAssessmentEntryMetadata()) return;
  if (!assessmentImportRows || assessmentImportRows.length === 0) {
    showToast('Choose a valid CSV file before importing results.');
    return;
  }
  const metadata = getAssessmentEntryMetadata();
  const nextRecords = [...lecturerAssessmentRecords];
  let addedCount = 0;
  let updatedCount = 0;
  const createdAt = new Date().toISOString();
  assessmentImportRows.forEach((row, index) => {
    const matchingIndex = nextRecords.findIndex((record) => isSameAssessmentResult(record, metadata, row.studentId));
    const record = {
      id: matchingIndex === -1 ? `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}` : nextRecords[matchingIndex].id,
      studentId: row.studentId,
      ...metadata,
      status: row.status,
      mark: row.mark,
      outOf: row.outOf,
      createdAt,
    };
    if (matchingIndex === -1) {
      nextRecords.push(record);
      addedCount += 1;
    } else {
      nextRecords[matchingIndex] = record;
      updatedCount += 1;
    }
  });
  if (updatedCount > 0 && !window.confirm(`This import will add ${addedCount} new result${addedCount === 1 ? '' : 's'} and update ${updatedCount} existing result${updatedCount === 1 ? '' : 's'} for this assessment. Continue?`)) {
    return;
  }
  try {
    window.localStorage.setItem(assessmentRecordsStorageKey, JSON.stringify(nextRecords));
  } catch (error) {
    console.error('Could not save imported assessment results.', error);
    showToast('Unable to save all results in this browser. No imported results were applied.');
    return;
  }
  lecturerAssessmentRecords = nextRecords;
  saveAssessmentEntryPreferences();
  renderLecturerAssessmentRecords();
  assessmentCsvInput.value = '';
  clearAssessmentCsvPreview();
  showToast(`Saved ${addedCount + updatedCount} results (${addedCount} new, ${updatedCount} updated).`);
});

loadLecturerUnitProgress();
unitProgressForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!loadLecturerUnitProgress()) return;
  const course = progressCourseInput.value;
  const year = Number(progressYearInput.value);
  const semester = Number(progressSemesterInput.value);
  const unit = progressUnitInput.value;
  const scale = Number(progressScaleInput.value);
  const lecturer = progressLecturerInput.value.trim();
  const matchingIndex = lecturerUnitProgressRecords.findIndex((record) => (
    record.course === course
    && Number(record.year) === year
    && Number(record.semester) === semester
    && record.unit === unit
  ));
  const record = {
    id: matchingIndex === -1
      ? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      : lecturerUnitProgressRecords[matchingIndex].id,
    course,
    year,
    semester,
    unit,
    scale,
    lecturer,
    createdAt: new Date().toISOString(),
  };
  const updatedRecords = [...lecturerUnitProgressRecords];
  if (matchingIndex === -1) updatedRecords.push(record);
  else updatedRecords[matchingIndex] = record;
  try {
    window.localStorage.setItem(unitProgressStorageKey, JSON.stringify(updatedRecords));
  } catch (error) {
    console.error('Could not save lecturer unit progress.', error);
    showToast('Unable to save unit progress in this browser.');
    return;
  }
  lecturerUnitProgressRecords = updatedRecords;
  renderLecturerUnitProgress();
  showToast(`${unit} progress saved at ${scale * 10}%.`);
});

loadStudentFlags();
flagStudentIdInput.addEventListener('input', renderStudentProfileLookup);
renderStudentProfileLookup();

const today = new Date();
const todayValue = campusData.localDateValue(today);
const tomorrowValue = campusData.localDateValue(campusData.addDays(today, 1));
venueDateInput.min = todayValue;
venueDateInput.value = classSchedule.availabilityDate && classSchedule.availabilityDate >= todayValue
  ? classSchedule.availabilityDate
  : tomorrowValue;
lessonDateInput.min = todayValue;
lessonDateInput.value = tomorrowValue;
assessmentScheduleDateInput.min = todayValue;
assessmentScheduleDateInput.value = tomorrowValue;

const venueCount = campusData.venueGroups.reduce((total, group) => (
  total + group.subgroups.reduce((subtotal, subgroup) => subtotal + subgroup.venues.length, 0)
), 0);
document.getElementById('lecturer-venue-count').textContent = String(venueCount);

campusData.venueGroups.forEach((group) => {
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
    if (subgroup.title) {
      const heading = document.createElement('h3');
      heading.textContent = subgroup.title;
      subgroupElement.append(heading);
    }

    const cards = document.createElement('div');
    cards.className = 'venue-cards';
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
      const freeMessage = document.createElement('p');
      freeMessage.className = 'venue-free-message';
      freeMessage.textContent = 'No lessons scheduled.';
      schedule.append(freeMessage);

      const bookButton = document.createElement('button');
      bookButton.className = 'venue-book-button';
      bookButton.type = 'button';
      bookButton.dataset.bookRoom = venue;
      bookButton.textContent = 'Plan lesson here';
      card.append(cardHeader, schedule, bookButton);
      cards.append(card);

    });
    subgroupElement.append(cards);
    content.append(subgroupElement);
  });
  details.append(summary, content);
  venueList.append(details);
});

function findLessonRoomConflict(room, date, startTime, endTime) {
  return classSchedule.lessons.find((lesson) => (
    lesson.status !== 'cancelled'
    && lesson.room === room
    && lesson.date === date
    && startTime < lesson.endTime
    && lesson.startTime < endTime
  ));
}

function renderLessonRoomOptions(preferredRoom) {
  const selectedRoom = preferredRoom === undefined ? lessonRoomInput.value : preferredRoom;
  const date = lessonDateInput.value;
  const startTime = lessonStartInput.value;
  const endTime = lessonEndInput.value;
  const hasValidTimeRange = Boolean(date && startTime && endTime && startTime < endTime);
  const availableRooms = new Set();
  lessonRoomInput.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = true;
  lessonRoomInput.append(placeholder);

  campusData.venueGroups.forEach((group) => {
    const availableInGroup = group.subgroups
      .flatMap((subgroup) => subgroup.venues)
      .filter((venue) => !hasValidTimeRange || !findLessonRoomConflict(venue, date, startTime, endTime));
    if (availableInGroup.length === 0) return;

    const optionGroup = document.createElement('optgroup');
    optionGroup.label = group.title;
    availableInGroup.forEach((venue) => {
      const option = document.createElement('option');
      option.value = venue;
      option.textContent = venue;
      optionGroup.append(option);
      availableRooms.add(venue);
    });
    lessonRoomInput.append(optionGroup);
  });

  if (selectedRoom && !availableRooms.has(selectedRoom)) {
    placeholder.textContent = `${selectedRoom} is booked during this time — choose another`;
  } else if (availableRooms.size === 0) {
    placeholder.textContent = 'No venues available for this date and time';
  } else {
    placeholder.textContent = 'Choose a venue';
  }
  if (selectedRoom && availableRooms.has(selectedRoom)) lessonRoomInput.value = selectedRoom;
  else lessonRoomInput.value = '';
}

function renderVenueAvailability() {
  const date = venueDateInput.value;
  let availableCount = 0;
  let bookedCount = 0;
  venueList.querySelectorAll('.venue-card').forEach((card) => {
    const lessons = classSchedule.lessons
      .filter((lesson) => lesson.status !== 'cancelled' && lesson.room === card.dataset.venue && lesson.date === date)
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

  document.getElementById('lecturer-available-count').textContent = String(availableCount);
  document.getElementById('lecturer-booked-count').textContent = String(bookedCount);
}

function renderLessonList() {
  const list = document.getElementById('lesson-list');
  const lessons = classSchedule.lessons
    .filter((lesson) => lesson.status !== 'cancelled' && lesson.date === venueDateInput.value)
    .sort((first, second) => first.startTime.localeCompare(second.startTime));
  list.replaceChildren();

  if (lessons.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No lessons booked for this date. All venues are free to schedule.';
    list.append(empty);
    return;
  }

  lessons.forEach((lesson) => {
    const card = document.createElement('article');
    card.className = 'lecturer-booking-card';
    const time = document.createElement('time');
    time.textContent = `${campusData.formatTime(lesson.startTime)}–${campusData.formatTime(lesson.endTime)}`;
    const details = document.createElement('div');
    details.className = 'lecturer-booking-details';
    const unit = document.createElement('strong');
    unit.textContent = lesson.unit;
    const topic = document.createElement('span');
    topic.textContent = lesson.topic;
    const meta = document.createElement('small');
    const cohort = lesson.course === 'all' ? 'All courses' : lesson.course;
    const year = lesson.year === 'all' ? 'all years' : `Year ${lesson.year}`;
    const group = campusData.normalizeGroupCode(lesson.group);
    const groupLabel = group === 'all' ? 'all groups' : `Group ${group}`;
    meta.textContent = `${lesson.room} · ${lesson.lecturer} · ${cohort} · ${year} · ${groupLabel}`;
    details.append(unit, topic, meta);

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cancel-booking-button';
    cancel.dataset.cancelBooking = lesson.id;
    cancel.textContent = 'Cancel';
    card.append(time, details, cancel);
    list.append(card);
  });
}

function renderScheduledAssessmentList() {
  const now = new Date();
  const assessments = classSchedule.assessments
    .filter((assessment) => assessment.status === 'scheduled'
      && new Date(`${assessment.date}T${assessment.endTime}:00`) > now)
    .sort((first, second) => (
      `${first.date}T${first.startTime}`.localeCompare(`${second.date}T${second.startTime}`)
    ));
  scheduledAssessmentCount.textContent = `${assessments.length} ${assessments.length === 1 ? 'assessment' : 'assessments'}`;
  scheduledAssessmentList.replaceChildren();

  if (assessments.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'assessment-empty';
    empty.textContent = 'No upcoming CATs or exams are scheduled.';
    scheduledAssessmentList.append(empty);
    return;
  }

  assessments.forEach((assessment) => {
    const item = document.createElement('article');
    item.className = 'assessment-record';
    const copy = document.createElement('div');
    copy.className = 'assessment-record-copy';
    const title = document.createElement('strong');
    title.textContent = `${assessment.assessmentType} · ${assessment.title} · ${assessment.unit}`;
    const details = document.createElement('small');
    const course = assessment.course === 'all' ? 'All courses' : assessment.course;
    const year = assessment.year === 'all' ? 'all years' : `Year ${assessment.year}`;
    const group = campusData.normalizeGroupCode(assessment.group);
    const groupLabel = group === 'all' ? 'all groups' : `Group ${group}`;
    const invigilators = Array.isArray(assessment.invigilators)
      ? `Invigilators: ${assessment.invigilators.join(', ')}`
      : assessment.lecturer;
    details.textContent = `${campusData.formatDate(assessment.date)} · ${campusData.formatTime(assessment.startTime)}–${campusData.formatTime(assessment.endTime)} · ${course}, ${year}, ${groupLabel} · ${invigilators}`;
    copy.append(title, details);
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'assessment-delete';
    cancel.dataset.cancelScheduledAssessment = assessment.id;
    cancel.textContent = 'Cancel';
    cancel.setAttribute('aria-label', `Cancel ${assessment.assessmentType}: ${assessment.title}`);
    item.append(copy, cancel);
    scheduledAssessmentList.append(item);
  });
}

function renderVenueFilters() {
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

function openLessonDialog(room) {
  renderLessonRoomOptions(room);
  lessonDialog.showModal();
}

document.getElementById('plan-lesson').addEventListener('click', () => openLessonDialog());
venueList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-book-room]');
  if (button) openLessonDialog(button.dataset.bookRoom);
});

function saveLesson(lesson) {
  const notification = {
    ...lesson,
    type: 'scheduled',
    createdAt: new Date().toISOString(),
    read: false,
  };
  const previousAvailabilityDate = classSchedule.availabilityDate;
  classSchedule.lessons.unshift(lesson);
  classSchedule.notifications.unshift(notification);
  classSchedule.availabilityDate = lesson.date;
  if (!saveClassSchedule()) {
    classSchedule.lessons.shift();
    classSchedule.notifications.shift();
    if (previousAvailabilityDate === undefined) delete classSchedule.availabilityDate;
    else classSchedule.availabilityDate = previousAvailabilityDate;
    return false;
  }
  venueDateInput.value = lesson.date;
  renderVenueAvailability();
  renderLessonList();
  renderVenueFilters();
  lessonForm.reset();
  lessonDateInput.value = tomorrowValue;
  renderLessonRoomOptions();
  lessonYearInput.disabled = false;
  lessonDialog.close();
  showToast('Lesson scheduled. A notice was saved for the selected student cohort.');
  return true;
}

assessmentScheduleCourseInput.addEventListener('change', () => {
  if (assessmentScheduleCourseInput.value === 'all') {
    assessmentScheduleYearInput.value = 'all';
    assessmentScheduleYearInput.disabled = true;
  } else {
    assessmentScheduleYearInput.disabled = false;
    if (assessmentScheduleYearInput.value === 'all') assessmentScheduleYearInput.value = '1';
  }
});

function getAssessmentInvigilators(value) {
  const names = value.split(/[\r\n,;]+/).map((name) => name.trim().replace(/\s+/g, ' ')).filter(Boolean);
  return [...new Map(names.map((name) => [name.toLocaleLowerCase(), name])).values()];
}

assessmentScheduleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const date = assessmentScheduleDateInput.value;
  const startTime = document.getElementById('schedule-assessment-start').value;
  const endTime = document.getElementById('schedule-assessment-end').value;
  const invigilatorInput = document.getElementById('schedule-assessment-invigilators');
  const invigilators = getAssessmentInvigilators(invigilatorInput.value);
  const currentDate = campusData.localDateValue(new Date());
  if (invigilators.length < 2) {
    invigilatorInput.setCustomValidity('Enter at least two different invigilators.');
    invigilatorInput.reportValidity();
    invigilatorInput.setCustomValidity('');
    return;
  }
  if (startTime >= endTime) {
    showToast('Choose an end time later than the assessment start.');
    return;
  }
  if (date < currentDate || new Date(`${date}T${startTime}:00`) <= new Date()) {
    showToast('Choose a future date and start time for the assessment.');
    return;
  }

  const assessment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    assessmentType: document.getElementById('schedule-assessment-type').value,
    title: document.getElementById('schedule-assessment-title').value.trim(),
    unit: document.getElementById('schedule-assessment-unit').value.trim(),
    invigilators,
    course: assessmentScheduleCourseInput.value,
    year: assessmentScheduleYearInput.value,
    group: campusData.normalizeGroupCode(assessmentScheduleGroupInput.value),
    date,
    startTime,
    endTime,
    status: 'scheduled'
  };
  classSchedule.assessments.unshift(assessment);
  if (!saveClassSchedule()) {
    classSchedule.assessments.shift();
    return;
  }
  assessmentScheduleForm.reset();
  assessmentScheduleDateInput.value = tomorrowValue;
  assessmentScheduleYearInput.disabled = false;
  renderScheduledAssessmentList();
  showToast('Assessment scheduled. The selected student cohort will see its countdown.');
});

scheduledAssessmentList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cancel-scheduled-assessment]');
  if (!button) return;
  const assessment = classSchedule.assessments.find((item) => item.id === button.dataset.cancelScheduledAssessment
    && item.status === 'scheduled');
  if (!assessment || !window.confirm(`Cancel ${assessment.assessmentType}: ${assessment.title}?`)) return;
  assessment.status = 'cancelled';
  if (!saveClassSchedule()) {
    assessment.status = 'scheduled';
    return;
  }
  renderScheduledAssessmentList();
  showToast('Assessment cancelled.');
});

lessonCourseInput.addEventListener('change', () => {
  if (lessonCourseInput.value === 'all') {
    lessonYearInput.value = 'all';
    lessonYearInput.disabled = true;
  } else {
    lessonYearInput.disabled = false;
    if (lessonYearInput.value === 'all') lessonYearInput.value = '1';
  }
});

[lessonDateInput, lessonStartInput, lessonEndInput].forEach((input) => {
  input.addEventListener('change', () => renderLessonRoomOptions());
});

lessonForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const unit = document.getElementById('lesson-unit').value.trim();
  const topic = document.getElementById('lesson-topic').value.trim();
  const room = lessonRoomInput.value;
  const lecturer = document.getElementById('lesson-lecturer').value.trim();
  const date = lessonDateInput.value;
  const startTime = document.getElementById('lesson-start').value;
  const endTime = document.getElementById('lesson-end').value;
  const course = lessonCourseInput.value;
  const year = lessonYearInput.value;
  const currentDate = campusData.localDateValue(new Date());

  if (!room) {
    showToast('Choose an available venue for the lesson.');
    return;
  }
  if (startTime >= endTime) {
    showToast('Choose an end time later than the lesson start.');
    return;
  }
  if (date < currentDate) {
    showToast('Choose today or a future date for the lesson.');
    return;
  }
  if (date === currentDate) {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (startTime <= currentTime) {
      showToast('Choose a future start time so students can plan ahead.');
      return;
    }
  }

  const conflict = findLessonRoomConflict(room, date, startTime, endTime);
  if (conflict) {
    showToast(`${room} is already booked from ${campusData.formatTime(conflict.startTime)} to ${campusData.formatTime(conflict.endTime)}.`);
    return;
  }

  saveLesson({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    unit,
    topic,
    room,
    lecturer,
    date,
    startTime,
    endTime,
    course,
    year,
    group: campusData.normalizeGroupCode(lessonGroupInput.value),
    status: 'scheduled',
  });
});

function cancelLesson(id) {
  const lesson = classSchedule.lessons.find((item) => item.id === id && item.status !== 'cancelled');
  if (!lesson || !window.confirm(`Cancel ${lesson.unit} in ${lesson.room}? A cancellation notice will be created for its cohort.`)) return;

  lesson.status = 'cancelled';
  classSchedule.notifications.unshift({
    ...lesson,
    type: 'cancelled',
    createdAt: new Date().toISOString(),
    read: false,
  });
  if (!saveClassSchedule()) {
    lesson.status = 'scheduled';
    classSchedule.notifications.shift();
    return;
  }
  renderVenueAvailability();
  renderLessonList();
  renderLessonRoomOptions();
  showToast('Lesson cancelled. A notice was saved for the affected cohort.');
}

document.getElementById('lesson-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-cancel-booking]');
  if (button) cancelLesson(button.dataset.cancelBooking);
});

studentFlagForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!loadStudentFlags()) return;
  renderStudentProfileLookup();
  const assessmentStatus = flagAssessmentStatusInput.value;
  const mark = assessmentStatus === 'received' ? Number(flagAssessmentMarkInput.value) : null;
  const outOf = assessmentStatus === 'received' ? Number(flagAssessmentOutOfInput.value) : null;
  if (assessmentStatus === 'received' && (!Number.isFinite(mark) || !Number.isFinite(outOf) || outOf <= 0 || mark < 0 || mark > outOf)) {
    showToast('Enter a valid mark and total for this lecturer follow-up.');
    return;
  }
  const flag = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    studentId: flagStudentIdInput.value.trim().toLocaleUpperCase(),
    studentName: matchedStudentProfile ? matchedStudentProfile.fullName : '',
    studentEmail: matchedStudentProfile ? matchedStudentProfile.universityEmail : '',
    lecturer: document.getElementById('flag-lecturer').value.trim(),
    course: document.getElementById('flag-course').value,
    year: document.getElementById('flag-year').value,
    unit: document.getElementById('flag-unit').value.trim(),
    reason: document.getElementById('flag-reason').value,
    assessmentType: flagAssessmentTypeInput.value,
    assessmentStatus,
    mark,
    outOf,
    details: document.getElementById('flag-details').value.trim(),
    createdAt: new Date().toISOString(),
    read: false
  };
  if (!flag.studentId || !flag.lecturer || !flag.details) {
    showToast('Complete the student number, lecturer name, and message.');
    return;
  }
  if (!saveStudentFlags([...studentFlags, flag])) return;
  renderStudentFlags();
  studentFlagForm.reset();
  showToast('Student follow-up sent to their profile notifications.');
});

studentFlagList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-student-flag]');
  if (!button || !loadStudentFlags()) return;
  const nextFlags = studentFlags.filter((flag) => flag.id !== button.dataset.removeStudentFlag);
  if (saveStudentFlags(nextFlags)) renderStudentFlags();
});

venueDateInput.addEventListener('change', () => {
  const previousDate = classSchedule.availabilityDate;
  classSchedule.availabilityDate = venueDateInput.value;
  if (!saveClassSchedule()) {
    if (previousDate === undefined) delete classSchedule.availabilityDate;
    else classSchedule.availabilityDate = previousDate;
  }
  renderVenueAvailability();
  renderLessonList();
});
document.getElementById('venue-search').addEventListener('input', renderVenueFilters);
document.getElementById('venue-filter').addEventListener('change', renderVenueFilters);

window.addEventListener('storage', (event) => {
  if (event.key === scheduleStorageKey) {
    classSchedule = readClassSchedule();
    const savedDate = classSchedule.availabilityDate;
    if (savedDate && savedDate >= campusData.localDateValue(new Date())) venueDateInput.value = savedDate;
    renderVenueAvailability();
    renderLessonList();
    renderVenueFilters();
    renderLessonRoomOptions();
  }
  if (event.key === studentFlagsStorageKey) {
    loadStudentFlags();
    renderStudentFlags();
  }
  if (event.key === studentProfileStorageKey) renderStudentProfileLookup();
});

renderVenueAvailability();
renderLessonList();
renderScheduledAssessmentList();
renderStudentFlags();
renderLessonRoomOptions();
