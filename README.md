# Somalink

An academic prototype for mutual collaboration between students and lecturers at the University of Eldoret.

## Features

- University of Eldoret palette: BurlyWood brown `#DEB887`, navy `#000033`, and white `#FFFFFF`
- Student identity profile with required name, student admission number, personal email address, photo, and class group; optional alternate email and academic details are shown in lecturer lookup
- Urgent alerts at home tab, an urgency-colored countdown circle for the nearest lesson, live countdown buttons for lessons, CATs, and exams, pinned notices, and a searchable venue directory
- Sponsored ad previews for study-abroad support, mobile data and WiFi, electronics, bootcamps, and student computer packages
- A separate lecturer workspace for date-specific room availability, lesson and assessment scheduling, and hiding rooms booked during the selected lesson time until the booking is cancelled
- A saved lecturer account profile with name, staff number, university email, and assigned unit, used to prefill lecturer details in the lecturer workspace
- CAT and exam schedules require at least two different invigilators
- Student-facing cohort notices for scheduled or cancelled lessons, filtered by course, year, and class group
- Lecturer-reported class-wide syllabus progress for Year 1 Computer Science units (MATH111, MATH112, COMP111, COMP112, PHY111, STAT111, SHUM111, and PHY PRAC), using a 1–10 scale mapped to 10–100%; the Journey overall is the average across eight units, with units not yet updated counted as 0%
- Read-only assessment journey by year and unit; lecturers upload CAT/exam marks and missed assessments
- Bulk CAT/exam result import from a downloadable CSV template, with row validation and duplicate-result updates
- Lecturer flags for low marks, absenteeism, missing marks, missed assessments, coursework, and support follow-ups
- Journey academic progress,pdf files for notes upoaded by lecturers and smart deadline reminders
- Lecturers directory, availability, quick consultation slots, and unit Q&A
- Profile and settings for course, year, campus, and notification preferences
- Motor-accessibility support with 48px touch targets, spaced mobile navigation, and clear keyboard focus indicators

## Run locally

Open `index.html` for the student portal. The separate lecturer workspace is `lecturer.html`. To test cross-page updates, open both pages from the same local server:

```powershell
python -m http.server 8000
```

Visit `http://localhost:8000/` and `http://localhost:8000/lecturer.html`.

Student and lecturer accounts use Firebase email/password authentication. Their profiles are stored in Firestore by authenticated account ID and remain available after sign-out or on another device; students' photos are stored in Firebase Storage. Lesson schedules, assessment records, flags, and syllabus-progress demo records remain browser-local and are not official university records. To report progress, a lecturer selects the course, year, semester, and unit, then rates syllabus coverage from 1 to 10; each point represents 10%. The Journey shows all eight configured units for the selected student/course/year/semester, and calculates overall progress as their average, treating unreported units as 0%. For class result entry, download the CSV template from Lecturer workspace → Assessment records, complete one row per student in a spreadsheet, save as CSV, then choose the file and import. Home reminders and lesson notices are filtered by the student's saved course, year, and class group.

The home page's sponsored cards are visual examples only; their offers and call-to-action labels are not live vendor campaigns or links.

## Firebase setup

The browser app initializes Firebase through ES module CDN imports and does not require npm. Firestore, Firebase Storage, Authentication, and Analytics use the SomaLink Firebase project configured in `firebase-client.js`. Run the app from a local HTTP server or HTTPS origin because browser service workers and Firebase modules require secure contexts.

Before testing, enable **Email/Password** in Firebase Console → Authentication → Sign-in method, enable Firebase Storage, and publish `firestore.rules` and `storage.rules` in the Firebase Console. Firebase Auth uses browser-local persistence: closing and reopening the app keeps the tester signed in; only the sign-out button ends that session. Sign-out clears the local profile cache, not the cloud account/profile, so the owner can sign in again to restore it. Account profiles are stored at `studentProfiles/{uid}` and `lecturerProfiles/{uid}`; profile writes and photo uploads are restricted to the signed-in owner. Student questions are written to `unitQuestions` and appear live in both portals; approved lecturers can answer there and replies appear live to signed-in students. Lecturer alerts are written to `alerts` and also appear live. Students sign in with the same email/password on each device. Lecturer accounts must be approved by an administrator: after creating the lecturer account, add an empty `authorizedLecturers/{uid}` document in Firestore Console using that account's Authentication UID. Only approved lecturer UIDs can query student profiles, publish alerts, or answer questions. The alert form also checks the prototype PIN `2027`, but the Firestore rule is the actual access control. Each app open increments `stats/pilotViews.totalViews`. Use demo information during the pilot; do not put real student records in a prototype. Schedule, progress, assessment records, and flags are still local demo data and do not yet sync between devices.
