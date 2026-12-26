<!-- spec-creator -->
# Spec: Comment length limit and character counter
Spec ID: SPEC-01
Status: approved
Supersedes: None
Modules: apps/react-vite

## Problem and user
A team member writing a comment on a discussion has no indication of how long a comment may be. The create comment form only rejects an empty comment, so a comment of any length can be submitted.

## Goals / Non-goals
### Goals
- **G-01** While writing a comment, the user can see how many characters are used and how many are allowed.
- **G-02** The create comment form sends no comment longer than 500 characters.
- **G-03** A user who exceeds the limit knows why the comment is not sent and loses none of the text.

### Non-goals
- Enforcing the limit in the API or mock API: excluded by the request. A request that does not come from this form can still carry a longer comment.
- Other forms (for example discussion create and edit): excluded by the request.
- `apps/nextjs-app` and `apps/nextjs-pages`: excluded by the request.
- Comments that already exist and are longer than 500 characters: they are displayed as they are today.
- Changing how whitespace-only comments are treated: they are accepted today and stay accepted.

## User stories
- **US-01** As a team member, I want to see how much of the limit I have used, so that I can keep my comment within it. (Goals: G-01)
- **US-02** As a team member, I want to be told when my comment is too long, so that I can shorten it without losing it. (Goals: G-02, G-03)
- **US-03** As a screen reader user, I want the counter and the limit to be available to me, so that I can write a comment within the limit. (Goals: G-01, G-03)

## Acceptance criteria (EARS)
"Comment length" means the length defined in AC-003.

### US-01
- **AC-001** [event] When the user opens the create comment form, the form shall show a counter reading 0 used of 500 allowed characters next to an empty body field. (Sources: IN-01, IN-07)
- **AC-002** [event] When the text in the body field changes, the counter shall show the current comment length together with the 500 allowed characters. (Sources: IN-01)
- **AC-003** [ubiquitous] The counter shall count the comment length as the number of UTF-16 code units in the body text, including every space and line break. (Sources: IN-04, D-03)
- **AC-004** [state] While the comment length is greater than 500, the counter shall be shown in the error colour. (Sources: IN-05, D-04)

### US-02
- **AC-005** [event] When the user types or pastes text that takes the comment length past 500, the body field shall keep the entire text. (Sources: IN-02, D-01)
- **AC-006** [state] While the comment length is greater than 500, the form shall show below the body field a message stating that a comment can be at most 500 characters. (Sources: IN-01, IN-03, D-02)
- **AC-007** [event] When the comment length returns to 500 or less, the form shall remove the limit message. (Sources: IN-03, D-02)
- **AC-008** [unwanted] If the user submits while the comment length is greater than 500, then the form shall not send a create comment request. (Sources: IN-01, IN-02)
- **AC-009** [unwanted] If the user submits while the comment length is greater than 500, then the form shall stay open with the text unchanged. (Sources: IN-02, D-01)
- **AC-010** [state] While the comment length is greater than 500 and no create request is pending, the Submit button shall stay enabled. (Sources: IN-03, D-02)
- **AC-011** [event] When the user submits a comment with a length from 1 to 500, the form shall send one create comment request (MC-01) with the text unchanged. (Sources: IN-01, IN-07)
- **AC-012** [unwanted] If the create comment request fails, then the form shall stay open with the text unchanged. (Sources: IN-07)
- **AC-013** [unwanted] If the user submits an empty body field, then the form shall show the "Required" error without sending a request. (Sources: IN-07)

### US-03
- **AC-014** [ubiquitous] The body field shall expose the counter as part of its accessible description. (Sources: IN-05, D-05)
- **AC-015** [event] When the comment length goes from 500 or less to more than 500, the form shall announce the limit message to screen readers once. (Sources: IN-05, D-05)
- **AC-016** [ubiquitous] The counter shall not be announced by screen readers on each text change. (Sources: IN-05, D-05)
- **AC-017** [ubiquitous] The body field shall keep "Body" as its accessible name, without the counter or the limit message in it. (Sources: IN-07, D-06)

## Edge cases
- **EC-01** Comment length exactly 500 → accepted, no limit message, counter not in error colour: AC-004, AC-006, AC-011.
- **EC-02** Comment length 501 → rejected: AC-006, AC-008.
- **EC-03** A very long paste (for example 10,000 characters) → all text kept, counter shows the real length: AC-002, AC-005.
- **EC-04** Emoji and other characters outside the Basic Multilingual Plane count as 2 or more, so fewer than 500 visible characters can exceed the limit: AC-003.
- **EC-05** Line breaks count as one character each: AC-003.
- **EC-06** Whitespace-only text of 1 to 500 characters → accepted as today: AC-011.
- **EC-07** The user closes the form with text in it and opens it again → empty field, counter at 0 of 500, as today: AC-001.
- **EC-08** The server rejects or fails a valid comment → text kept: AC-012. The existing error notification is unchanged.

## Non-functional requirements
- **NFR-01** [accessibility] The over-limit state is conveyed by the message text as well as by colour. (Sources: IN-03, IN-05)
- **NFR-02** [limits] The maximum comment length in this form is 500, measured as in AC-003. (Sources: IN-01, IN-04)
- **NFR-03** [security] The limit is a usability rule enforced only in the browser and must not be relied on as a security control. (Sources: IN-01)

## Module contracts
| ID | Producer → consumer | Channel (route, shared contract, event, DB table) | Data (fields, shape) | New / changed / existing | ACs |
|----|----------------------|--------------------------------------------------------|----------------------|--------------------------|-----|
| MC-01 | react-vite create comment form → comments API | `POST /comments` | `{ discussionId: string, body: string }` | existing, unchanged; the form now only sends `body` of length 1 to 500 | AC-008, AC-011 |

## Inputs and provenance
| ID | Kind (user request, user answer, design PNG, artifact, code, existing spec, researcher report) | Reference (path, `path:line`, link, Q&A round) | What it contributed |
|----|------|-----------|---------------------|
| IN-01 | user request | original request | Counter, 500 limit, blocked submit with a visible reason, scope |
| IN-02 | user answer | Q&A round 1, "Over limit" | Accept text past 500, block submit |
| IN-03 | user answer | Q&A round 1, "Feedback" | Message while typing, Submit stays clickable |
| IN-04 | user answer | Q&A round 1, "Counting" | Raw text length |
| IN-05 | user answer | Q&A round 1, "UX extras" | Over-limit highlight and screen reader support accepted, near-limit warning rejected |
| IN-06 | code | `apps/react-vite/src/features/comments/api/create-comment.ts:10-23` | Current rule is "Required" only; request shape |
| IN-07 | code | `apps/react-vite/src/features/comments/components/create-comment.tsx:30-74`, `apps/react-vite/e2e/tests/smoke.spec.ts:58` | Current form behaviour: drawer, "Body" field, Submit button, existing tests find the field by "Body" |

Design findings from the analysis (no design files were provided; findings come from the request and the current form):
| ID | Kind (gap, corner case, contract, UX) | Design (IN-NN, screen) | Finding | Resolved in |
|----|------|--------|---------|-------------|
| D-01 | gap | IN-01, create comment form | Behaviour when input passes 500 was not stated | AC-005, AC-009 |
| D-02 | gap | IN-01, create comment form | When and how the reason is shown was not stated | AC-006, AC-007, AC-010 |
| D-03 | corner case | IN-01, create comment form | "Character" is ambiguous for emoji and line breaks | AC-003, EC-04, EC-05 |
| D-04 | UX | IN-01, counter | Over-limit counter should stand out | AC-004, UX-01 |
| D-05 | UX | IN-01, counter | Counter and limit need to reach screen reader users | AC-014, AC-015, AC-016, UX-02 |
| D-06 | corner case | IN-07, body field | Adding a counter could change the field's accessible name | AC-017 |

## Untrusted inputs
| Input | Enters at | Sink (LLM prompt, rendered DOM, SQL, file path, shell, log) | Required handling | ACs |
|-------|-----------|--------------------------------------------------------------|-------------------|-----|
| Comment body typed or pasted by the user | Create comment body field | `POST /comments`; later rendered to the DOM as markdown in the comments list | The form rejects lengths over 500; the existing sanitisation at display (`apps/react-vite/src/components/ui/md-preview/md-preview.tsx:15`) stays unchanged | AC-008, AC-011 |

## UX proposals
- **UX-01** [accepted] Show the counter in the error colour above 500, so the problem is visible at a glance. Cost: small. → AC-004.
- **UX-02** [accepted] Link the counter to the field and announce crossing the limit. Cost: small to medium. → AC-014, AC-015, AC-016.
- **UX-03** [rejected] Warning style from 450 characters. Cost: small, one more state to test.

## Open questions
None: every gap raised in the analysis was answered.
