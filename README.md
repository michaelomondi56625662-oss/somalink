# Somalink

Somalink is a responsive front-end concept for a learning coordination portal at the University of Eldoret. It brings room scheduling, syllabus progress, shared study materials, assessments, marks access, announcements, and student feedback into one place.

## Run locally

Open `index.html` in a browser, or serve this project folder:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

## Prototype scope

This project is a standalone HTML, CSS, and JavaScript prototype; it has no server, university account integration, or shared database. Room bookings, assessment reminders, polls, and feedback are simulated in the current browser session. Sample unit notes are previews, not official course PDFs.

The 4-digit PIN screen does not authenticate a PIN or expose real marks. Confidential marks, member accounts, lecturer permissions, uploaded PDF notes, and campus-wide shared schedules require a university-backed service with appropriate access controls and storage.
