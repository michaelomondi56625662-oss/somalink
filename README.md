# Somalink

An academic prototype for mutual collaboration between students and lecturers at the University of Eldoret.

## Features

- University of Eldoret palette: BurlyWood brown `#DEB887`, bright blue `#3D6EF5`, and white `#FFFFFF`
- Student identity profile with required name, student admission number, personal email address, and photo; optional alternate email and academic details are shown in lecturer lookup
- Urgent alerts at home tab, countdown, pinned notices, daily schedule, and searchable venue directory
- A separate lecturer workspace for date-specific room availability, lesson scheduling, and overlap prevention
- Student-facing cohort notices for scheduled or cancelled lessons
- Profile privacy PIN and student-entered CAT/exam mark follow-up tracker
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

This prototype uses in-page demo data and local browser interactions only. Student profile details, assessment records, PIN verifier, and lecturer flags are browser-local; profile details can be viewed in the lecturer workspace on the same browser, but they are not access-controlled or delivered to other devices. The four-digit PIN is only a screen lock, not secure authentication, and marks entered by students are not official university marks. Student flags require the student's number to match the one saved in their profile. The lecturer workspace is a separate page, but it is not access-controlled. Real student records, authenticated lecturer roles, campus-wide availability, and notifications require a university-backed service with appropriate access controls.
