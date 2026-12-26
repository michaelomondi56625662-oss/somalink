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

This prototype uses in-page demo data and local browser interactions only. Student profile details, lecturer-reported unit progress, lecturer-uploaded assessment records, lesson plans, and scheduled CAT/exam reminders are stored in this browser; profile details can be viewed in the lecturer workspace on the same browser, but data is not access-controlled or delivered to other devices. To report progress, a lecturer selects the student's course, year, semester, and unit, then rates syllabus coverage from 1 to 10; each point represents 10%. The Journey shows all eight configured units for the selected student/course/year/semester, and calculates overall progress as their average, treating unreported units as 0%. For class result entry, download the CSV template from Lecturer workspace → Assessment records, complete one row per student in a spreadsheet, save as CSV, then choose the file and import. The lecturer and assessment details apply to every row; the lecturer name and recent unit/year/semester/type defaults are remembered in this browser. Home reminders and lesson notices are filtered by the student's saved course, year, and class group; lecturers should use the same group code students enter in their profiles or choose “all” to target every group. The assessment journey in Profile → Privacy is read-only for students and shows lecturer-entered CAT/exam marks and missed assessments by year and unit. The lecturer workspace is not authenticated, so these demo records are not secure official university records. Student flags require the student's number to match the one saved in their profile. Real student records, authenticated lecturer roles, campus-wide availability, and notifications require a university-backed service with appropriate access controls.

The home page's sponsored cards are visual examples only; their offers and call-to-action labels are not live vendor campaigns or links.

## Firebase setup

The browser app initializes Firebase through ES module CDN imports and does not require npm. Firestore and Firebase Analytics use the SomaLink Firebase project configured in `firebase-client.js`. Run the app from a local HTTP server or HTTPS origin because browser service workers and Firebase modules require secure contexts.

The lecturer workspace publishes unit alerts to the Firestore `alerts` collection after entering the prototype PIN `2027`, and the student home screen listens for those alerts in real time. Each app open silently increments `stats/pilotViews.totalViews` for the pilot page-view counter. Student profiles are saved to Firestore `studentProfiles` and photos to Firebase Storage, keyed by the normalized student number, so profile lookups work across devices. Enable Firebase Storage and configure Firestore/Storage rules in the Firebase Console before testing. Because the prototype has no authentication, use test data only and do not allow public access to real student information.
