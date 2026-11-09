const navButtons = document.querySelectorAll('[data-view]');
const viewPanels = document.querySelectorAll('[data-view-panel]');
const breadcrumbCurrent = document.getElementById('breadcrumb-current');
const toast = document.getElementById('toast');
let toastTimeout;

function dateOffset(offset) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function dateParts(date) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(date);
}

function localDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

document.getElementById('today-date').textContent = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date()).toUpperCase();
document.getElementById('tomorrow-date').textContent = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(dateOffset(1));

const assessmentDateInput = document.getElementById('assessment-date');
assessmentDateInput.min = localDateValue(dateOffset(0));
assessmentDateInput.value = localDateValue(dateOffset(2));

document.querySelectorAll('.assessment-card[data-day-offset]').forEach((card) => {
  const offset = Number(card.dataset.dayOffset);
  const parts = dateParts(dateOffset(offset));
  const month = parts.find((part) => part.type === 'month').value.toUpperCase();
  const day = parts.find((part) => part.type === 'day').value;
  const weekday = parts.find((part) => part.type === 'weekday').value.toUpperCase();
  const dateBox = card.querySelector('.assessment-date');
  dateBox.querySelector('span').textContent = month;
  dateBox.querySelector('strong').textContent = day;
  dateBox.querySelector('small').textContent = weekday;

  if (offset > 0) {
    const dueLabel = card.querySelector('.due-label');
    dueLabel.textContent = offset === 1 ? 'TOMORROW' : `IN ${offset} DAYS`;
  }
});

const viewNames = {
  rooms: 'Room finder',
  progress: 'Unit progress',
  assessments: 'Assessments',
  community: 'Announcements & ideas',
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('is-visible'), 3000);
}

function activateView(name) {
  navButtons.forEach((button) => {
    const active = button.dataset.view === name;
    button.classList.toggle('is-active', active);
    if (active) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  viewPanels.forEach((panel) => {
    const active = panel.dataset.viewPanel === name;
    panel.hidden = !active;
    panel.classList.toggle('is-visible', active);
  });

  breadcrumbCurrent.textContent = viewNames[name];
}

navButtons.forEach((button) => {
  button.addEventListener('click', () => activateView(button.dataset.view));
});

document.querySelectorAll('[data-view-link]').forEach((button) => {
  button.addEventListener('click', () => activateView(button.dataset.viewLink));
});

const bookingDialog = document.getElementById('booking-dialog');
const bookingRoom = document.getElementById('booking-room');
const bookingForm = document.getElementById('booking-form');
const roomGrid = document.getElementById('room-grid');

function openBooking(roomName) {
  if (roomName) {
    bookingRoom.value = roomName;
  }
  bookingDialog.showModal();
}

document.querySelectorAll('[data-open-booking]').forEach((button) => {
  button.addEventListener('click', () => openBooking());
});

document.querySelectorAll('[data-book-room]').forEach((button) => {
  button.addEventListener('click', () => openBooking(button.dataset.bookRoom));
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const roomName = bookingRoom.value;
  const unit = document.getElementById('booking-unit').value.trim();
  const arrival = document.getElementById('booking-arrival').value;
  const departure = document.getElementById('booking-departure').value;

  if (arrival >= departure) {
    showToast('Choose a departure time later than your arrival.');
    return;
  }

  const card = [...roomGrid.querySelectorAll('.room-card')].find((item) => item.dataset.room === roomName);
  if (card) {
    const timeLabel = card.querySelector('.room-meta span');
    timeLabel.innerHTML = `<span class="meta-icon" aria-hidden="true">◷</span> ${formatTime(arrival)}–${formatTime(departure)} · ${escapeHTML(unit)}`;
    card.dataset.availability = 'booked';
    const tag = card.querySelector('.room-tag');
    tag.className = 'room-tag tag-busy';
    tag.innerHTML = '<span></span> BOOKED';
  }

  bookingForm.reset();
  bookingDialog.close();
  showToast('Room booking added to this device’s demo schedule.');
});

function formatTime(value) {
  const [hours, minutes] = value.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

document.querySelector('[data-scroll-rooms]').addEventListener('click', () => {
  document.getElementById('room-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('building-filter').addEventListener('change', (event) => {
  const building = event.target.value;
  roomGrid.querySelectorAll('.room-card').forEach((card) => {
    card.hidden = building !== 'all' && card.dataset.building !== building;
  });
});

document.getElementById('year-filter').addEventListener('change', (event) => {
  const year = event.target.value;
  document.querySelectorAll('.unit-card').forEach((card) => {
    card.hidden = year !== 'all' && card.dataset.year !== year;
  });
});

const pollDialog = document.getElementById('poll-dialog');
document.querySelectorAll('[data-poll]').forEach((button) => {
  button.addEventListener('click', () => {
    document.getElementById('poll-unit-name').textContent = button.dataset.poll;
    pollDialog.showModal();
  });
});

document.querySelectorAll('[data-poll-vote]').forEach((button) => {
  button.addEventListener('click', () => {
    const vote = button.dataset.pollVote === 'on-track' ? 'on track' : 'needs more support';
    pollDialog.close();
    showToast(`Your check-in was recorded as “${vote}” for this demo.`);
  });
});

const noteDetails = {
  mathematics: {
    title: 'MAT 110 · Foundations of Mathematics',
    description: 'Week 1–4 overview · Shared by Dr. Irene Kiptoo',
    heading: 'Core topics in this study guide',
    topics: ['Sets, number systems, and mathematical notation', 'Linear equations and inequalities', 'Functions, graphs, and worked examples'],
  },
  ecology: {
    title: 'BIO 204 · Ecology & Conservation',
    description: 'Field guide · Shared by the School of Agriculture',
    heading: 'Field guide overview',
    topics: ['Sampling methods and field observations', 'Habitat assessment and species records', 'Conservation principles and report format'],
  },
};

const noteDialog = document.getElementById('note-dialog');
document.querySelectorAll('[data-note]').forEach((button) => {
  button.addEventListener('click', () => {
    const note = noteDetails[button.dataset.note];
    document.getElementById('note-title').textContent = note.title;
    document.getElementById('note-description').textContent = note.description;
    const preview = document.getElementById('note-preview');
    preview.replaceChildren();

    const heading = document.createElement('h3');
    heading.textContent = note.heading;
    const list = document.createElement('ul');
    note.topics.forEach((topic) => {
      const item = document.createElement('li');
      item.textContent = topic;
      list.append(item);
    });
    const noteMessage = document.createElement('p');
    noteMessage.textContent = 'This preview is sample content. Lecturers can upload approved PDF notes when the university connects a secure service.';
    preview.append(heading, list, noteMessage);
    noteDialog.showModal();
  });
});

document.getElementById('print-notes').addEventListener('click', () => window.print());

document.getElementById('upload-note').addEventListener('click', () => {
  showToast('Note sharing is a prototype. Uploaded PDFs need a university-backed storage service.');
});

document.querySelectorAll('[data-assessment-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    const status = button.dataset.assessmentFilter;
    document.querySelectorAll('[data-assessment-filter]').forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle('is-selected', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    document.querySelectorAll('.assessment-card').forEach((card) => {
      card.hidden = card.dataset.status !== status;
    });
  });
});

const assessmentDialog = document.getElementById('assessment-dialog');
document.querySelector('[data-open-assessment]').addEventListener('click', () => assessmentDialog.showModal());

document.getElementById('assessment-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.getElementById('assessment-name').value.trim();
  const unit = document.getElementById('assessment-unit').value.trim();
  const dateValue = document.getElementById('assessment-date').value;
  const time = document.getElementById('assessment-time').value;
  if (dateValue < localDateValue(dateOffset(0))) {
    showToast('Choose today or a future date for an assessment reminder.');
    return;
  }
  const date = new Date(`${dateValue}T12:00:00`);
  const parts = dateParts(date);
  const month = parts.find((part) => part.type === 'month').value.toUpperCase();
  const day = parts.find((part) => part.type === 'day').value;
  const weekday = parts.find((part) => part.type === 'weekday').value.toUpperCase();
  const card = document.createElement('article');
  card.className = 'assessment-card';
  card.dataset.status = 'upcoming';
  const dateBox = document.createElement('div');
  dateBox.className = 'assessment-date';
  dateBox.innerHTML = `<span>${month}</span><strong>${day}</strong><small>${weekday}</small>`;
  const details = document.createElement('div');
  details.className = 'assessment-details';
  const type = document.createElement('span');
  type.className = 'assessment-type type-exam';
  type.textContent = 'REMINDER';
  const title = document.createElement('h3');
  title.textContent = name;
  const metadata = document.createElement('p');
  metadata.textContent = `${unit} · ${formatTime(time)} · Personal reminder`;
  details.append(type, title, metadata);
  const label = document.createElement('span');
  label.className = 'due-label';
  label.textContent = 'MY REMINDER';
  card.append(dateBox, details, label);
  document.getElementById('assessment-list').prepend(card);
  const upcomingTab = document.querySelector('[data-assessment-filter="upcoming"]');
  if (upcomingTab.getAttribute('aria-selected') !== 'true') {
    upcomingTab.click();
  }
  const upcomingCount = upcomingTab.querySelector('span');
  upcomingCount.textContent = String(Number(upcomingCount.textContent) + 1);
  const nextCount = document.querySelector('.callout-count strong');
  nextCount.textContent = String(Number(nextCount.textContent) + 1);
  document.getElementById('assessment-form').reset();
  assessmentDialog.close();
  showToast('Personal assessment reminder added to this device.');
});

const pinForm = document.getElementById('pin-form');
pinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const pin = document.getElementById('pin-input').value;
  const message = document.getElementById('pin-message');
  if (!/^\d{4}$/.test(pin)) {
    message.textContent = 'Enter a 4-digit PIN. This demo still cannot authenticate or retrieve marks.';
  } else {
    message.textContent = 'This prototype does not authenticate PINs or contain real marks. Secure results need a university-backed sign-in service.';
  }
});

document.getElementById('post-filter').addEventListener('change', (event) => {
  document.querySelectorAll('.post-card').forEach((card) => {
    card.hidden = event.target.value !== 'all' && card.dataset.postType !== event.target.value;
  });
});

document.querySelectorAll('[data-appreciate]').forEach((button) => {
  button.addEventListener('click', () => {
    const count = button.querySelector('b');
    const isLiked = button.classList.toggle('is-liked');
    count.textContent = String(Number(count.textContent) + (isLiked ? 1 : -1));
  });
});

document.querySelectorAll('[data-reply]').forEach((button) => {
  button.addEventListener('click', () => showToast('Replies will be available when campus accounts are connected.'));
});

const feedbackMessage = document.getElementById('feedback-message');
const charCount = document.getElementById('char-count');
feedbackMessage.addEventListener('input', () => {
  charCount.textContent = `${feedbackMessage.value.length} / 400`;
});

document.getElementById('feedback-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const message = feedbackMessage.value.trim();
  if (!message) return;
  const type = document.getElementById('feedback-type').value;
  const post = document.createElement('article');
  post.className = 'post-card';
  post.dataset.postType = 'idea';

  const author = document.createElement('div');
  author.className = 'post-author';
  const avatar = document.createElement('div');
  avatar.className = 'avatar avatar-green';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = 'JM';
  const identity = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = 'James Mwangi';
  const role = document.createElement('span');
  role.textContent = 'Student · Demo profile';
  identity.append(name, role);
  const time = document.createElement('time');
  time.textContent = 'Just now';
  author.append(avatar, identity, time);

  const label = document.createElement('span');
  label.className = 'post-label label-idea';
  label.textContent = type === 'appreciation' ? 'APPRECIATION' : type === 'question' ? 'QUESTION' : 'STUDENT IDEA';
  const content = document.createElement('p');
  content.textContent = message;
  const actions = document.createElement('div');
  actions.className = 'post-actions';
  const appreciationButton = document.createElement('button');
  appreciationButton.className = 'post-action';
  appreciationButton.type = 'button';
  appreciationButton.dataset.appreciate = '';
  appreciationButton.innerHTML = '<span aria-hidden="true">♡</span> Appreciate <b>0</b>';
  appreciationButton.addEventListener('click', () => {
    const count = appreciationButton.querySelector('b');
    const isLiked = appreciationButton.classList.toggle('is-liked');
    count.textContent = String(Number(count.textContent) + (isLiked ? 1 : -1));
  });
  const replyButton = document.createElement('button');
  replyButton.className = 'post-action';
  replyButton.type = 'button';
  replyButton.innerHTML = '<span aria-hidden="true">◌</span> Reply';
  replyButton.addEventListener('click', () => showToast('Replies will be available when campus accounts are connected.'));
  actions.append(appreciationButton, replyButton);

  const heading = document.createElement('h3');
  heading.textContent = label.textContent === 'APPRECIATION' ? 'A note of appreciation' : label.textContent === 'QUESTION' ? 'A student question' : 'A student idea';
  post.append(author, label, heading, content, actions);
  document.getElementById('post-list').prepend(post);
  document.getElementById('feedback-form').reset();
  charCount.textContent = '0 / 400';
  showToast('Your post was added locally for this demo only.');
});
