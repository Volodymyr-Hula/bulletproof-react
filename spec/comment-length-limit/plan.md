<!-- planner-plan -->
# Plan — Comment length limit and character counter
Spec: spec/comment-length-limit/spec.md (SPEC-01)

Paths below are relative to the repo root. `RV` = `apps/react-vite`.

## Coverage
Test IDs refer to Test plan.

| AC / EC / NFR | Tasks | Test |
|---|---|---|
| AC-001 | T-002 | CT-1 |
| AC-002 | T-002 | CT-2, CT-3 |
| AC-003 | T-001 (limit), T-002 (counter) | CT-3 |
| AC-004 | T-002 | CT-2 |
| AC-005 | T-002 (no `maxLength` attribute, no truncation) | CT-4 |
| AC-006 | T-001 (text), T-002 (shown while typing) | CT-2 |
| AC-007 | T-002 | CT-2 |
| AC-008 | T-001 | CT-4 |
| AC-009 | T-001 | CT-4 |
| AC-010 | T-002 (Submit button left as it is; do not disable it on the limit) | CT-4 |
| AC-011 | T-001 (accepts 1 to 500, no trimming) | CT-5 |
| AC-012 | None: already true, the drawer closes only on `isSuccess` (Context 3) | CT-6 (regression) |
| AC-013 | T-001 (keeps `min(1, 'Required')`), T-002 (keeps form mode) | CT-7 |
| AC-014 | T-002 | CT-1, CT-2 |
| AC-015 | T-002 | CT-2, manual screen reader check |
| AC-016 | T-002 | CT-2, manual screen reader check |
| AC-017 | T-002 | CT-1, CT-2, existing `smoke.spec.ts` |
| EC-01 | T-001, T-002 | CT-2, CT-5 |
| EC-02 | T-001, T-002 | CT-2, CT-4 |
| EC-03 | T-002 | CT-4 |
| EC-04 | T-001, T-002 | CT-3 |
| EC-05 | T-001, T-002 | CT-3 |
| EC-06 | T-001 (no trim or refine added) | CT-5 |
| EC-07 | T-002 (length is derived from form state, which is recreated on reopen) | CT-1 |
| EC-08 | None: same as AC-012; the interceptor notification is not touched (Context 9) | CT-6 (regression) |
| NFR-01 | T-002 | CT-2 |
| NFR-02 | T-001 (one shared constant) | CT-2, CT-4 |
| NFR-03 | None: no API or mock API change; the rule stays in the form schema only | Not worth a test |

## Context
All items are `verified` unless labelled.

1. **Form schema**, `RV/src/features/comments/api/create-comment.ts:10-13`: `body: z.string().min(1, 'Required')`. It is used only by the create comment form (`RV/src/features/comments/components/create-comment.tsx:9,58`), so a limit here affects nothing else.
2. **The field**, `RV/src/features/comments/components/create-comment.tsx:66-72`: `{({ register, formState }) => (<Textarea label="Body" error={formState.errors['body']} ...`. The render prop receives all form methods: `RV/src/components/ui/form/form.tsx:177` `children: (methods: UseFormReturn<TFormValues>) => React.ReactNode`.
3. **Closing and submitting**, `RV/src/features/comments/components/create-comment.tsx:32` `isDone={createCommentMutation.isSuccess}` and `:45` `disabled={createCommentMutation.isPending}`. A failed request neither closes nor resets the form.
4. **Validation timing**, `RV/src/components/ui/form/form.tsx:193`: `useForm({ ...options, resolver: zodResolver(schema) })`. The create comment form passes no `mode`, so schema errors first appear on submit, not while typing.
5. **Label wraps the field**, `RV/src/components/ui/form/field-wrapper.tsx:23-27`: `<Label>{label}<div className="mt-1">{children}</div></Label>` followed by `<Error errorMessage={error?.message} />`. Anything rendered inside `FieldWrapper` children becomes part of the accessible name; `Error` is outside the label.
6. **Error message**, `RV/src/components/ui/form/error.tsx:10-12`: `role="alert"`, `aria-label={errorMessage}`, `className="text-sm font-semibold text-red-500"`. It is mounted only when there is a message (`:6`).
7. **Extra attributes reach the textarea**, `RV/src/components/ui/form/textarea.tsx:24-25`: `{...registration}` then `{...props}`, so `aria-describedby` can be passed without changing the shared component.
8. **Existing ID pattern**, `RV/src/components/ui/form/form.tsx:82`: `const id = React.useId();`.
9. **Failed request notification**, `RV/src/lib/api-client.ts:27-31`: `addNotification({ type: 'error', title: 'Error', message })`.
10. **Library behaviour in the installed versions**
    - Zod 3.23.6 compares the raw string length: `RV/node_modules/zod/lib/types.js:447` `if (input.data.length > check.value)`. JavaScript string `length` is the number of UTF-16 code units, the same measure as AC-003.
    - React Hook Form 7.51.3 has `watch(name)`: `RV/node_modules/react-hook-form/dist/types/form.d.ts:329,628`. A watched field re-renders on every change even when validation is skipped: `RV/node_modules/react-hook-form/dist/index.esm.mjs:1940,1947-1950` `const shouldRender = !isEmptyObject(fieldState) || watched;`. No code in `RV/src` uses `watch` or `useWatch` yet.
    - `FieldError` is `{ type, message?, ... }`: `RV/node_modules/react-hook-form/dist/types/errors.d.ts:10-16`.
11. **Existing tests that find the field by "body"**
    - `RV/src/app/routes/app/discussions/__tests__/discussion.test.tsx:92` `within(drawer).findByText(/body/i)`: needs exactly one match in the drawer.
    - `RV/e2e/tests/smoke.spec.ts:57-58` `page.getByLabel('Body')`: also matches `aria-label`.
    - The smoke test comment comes from `randParagraph()` (`RV/src/testing/data-generators.ts:63`). Every paragraph in the installed `@ngneat/falso` data is 500 characters or shorter (searched `RV/node_modules/@ngneat/falso/index.js`), so the smoke test still submits.
12. **Integration test pattern for a feature component**, `RV/src/features/auth/components/__tests__/login-form.test.tsx:16`: `await renderApp(<LoginForm onSuccess={onSuccess} />, { user: null });`.

## Constraints
- Only `RV` changes; the API, the mock API, other forms and the Next.js apps stay as they are (spec Non-goals). The mock handler `RV/src/testing/mocks/handlers/comments.ts` is not touched.
- `RV/src/components/ui/form/*` is shared by the discussion and profile forms (`RV/src/features/discussions/components/create-discussion.tsx:62`, `update-discussion.tsx:78`, `RV/src/features/users/components/update-profile.tsx:81`). This plan does not change it.
- No cross-feature imports, one-way flow shared → features → app: `RV/.eslintrc.cjs:46-96`.
- Absolute `@/` imports, kebab-case file names, ordered imports, LF line endings: `AGENTS.md` (Code Standards), `RV/.eslintrc.cjs:100-137`.
- The counter and the limit message must not contain the word "body" in text or `aria-label` (Context 11).
- `@testing-library/dom` rules apply to tests through `plugin:testing-library/react` (`RV/.eslintrc.cjs:40`): query by role or text, do not walk DOM nodes.
- No new dependency is needed; `yarn.lock` does not change.

## Assumptions
- **Counter wording** is `"{used} of 500 characters used"`. The spec sets the content, not the text; this form reads well visually and as an accessible description, so no hidden text is needed.
- **Message wording** is `"Comment can be at most 500 characters"`. It states AC-006 and avoids the word "body".
- **Counter position** is directly under the field; while a message is shown, the message sits between the field and the counter. This avoids changing the shared `FieldWrapper`.
- **Error colour** is `text-red-500`, the colour the form's own error message uses (Context 6), so the counter and the message match.
- **The limit message is not added to `aria-describedby`.** AC-014 asks only for the counter there, and AC-015 asks for a single announcement, which `role="alert"` already gives.
- **"Required" keeps its current timing**: after a submit attempt, not while typing, because the spec does not ask for a change.

## Open questions
None.

## Design
- **Affected files:**
  - `RV/src/features/comments/api/create-comment.ts` — modify: the limit, its message and the schema rule.
  - `RV/src/features/comments/components/create-comment.tsx` — modify: counter, live message, accessible description.
  - `RV/src/features/comments/components/__tests__/create-comment.test.tsx` — create, after the implementation (Test plan).
- **Contracts:** MC-01 is unchanged: `POST /comments` with `{ discussionId: string, body: string }`. The schema only narrows `body` to 1 to 500; `CreateCommentInput` keeps its type.
- **Schema module exports:**
  ```ts
  export const MAX_COMMENT_LENGTH = 500;
  export const COMMENT_TOO_LONG_MESSAGE = `Comment can be at most ${MAX_COMMENT_LENGTH} characters`;
  // body: z.string().min(1, 'Required').max(MAX_COMMENT_LENGTH, COMMENT_TOO_LONG_MESSAGE)
  ```
- **Component shape** (inside the existing `Form` render prop):
  ```tsx
  const commentLength = watch('body').length;
  const isOverLimit = commentLength > MAX_COMMENT_LENGTH;
  // Textarea: error = isOverLimit ? { type: 'too_big', message: COMMENT_TOO_LONG_MESSAGE } : formState.errors['body']
  //           aria-describedby = counterId (React.useId() in CreateComment)
  // <p id={counterId}> sibling after Textarea, both inside one <div>
  ```
- **Flow:**
  1. On each change `watch('body')` re-renders the form; length and over-limit state are computed during render, with no extra state or effect.
  2. Above 500, the limit error is passed to `Textarea`. `Error` mounts once with `role="alert"`, so the crossing is announced once; further typing does not change its content.
  3. On submit, the Zod schema blocks lengths of 0 and above 500, so `onSubmit` and the mutation do not run and the text stays.
  4. Back at 500 or less, the derived error is gone. If a submit was attempted, React Hook Form revalidates on the same change and clears its own copy of the error.
- **UI:** in the "Create Comment" drawer, under the body field. Empty state: `0 of 500 characters used` in `text-muted-foreground`. Over-limit state: message plus counter in `text-red-500`. Loading and request error states are unchanged.
- **Alternatives rejected:**
  - `mode: 'onChange'` on the form: shorter, but clearing the field would show "Required" before any submit, which the spec does not ask for.
  - A counter prop on the shared `Textarea` or `FieldWrapper`: only one form needs it, and it widens the change to every form.
  - The HTML `maxLength` attribute: truncates typed and pasted text, against AC-005.

## Checks
| Command | Covers | Source |
|---|---|---|
| `yarn --cwd apps/react-vite check-types` | react-vite: types | `apps/react-vite/package.json:14`, `.github/workflows/react-vite-ci.yml:35` |
| `yarn --cwd apps/react-vite lint` | react-vite: lint and formatting | `apps/react-vite/package.json:13`, `.github/workflows/react-vite-ci.yml:33` |
| `yarn --cwd apps/react-vite test --run` | react-vite: unit and integration tests (`--run` avoids watch mode) | `apps/react-vite/package.json:10`, `.github/workflows/react-vite-ci.yml:31` |
| `yarn --cwd apps/react-vite build` | react-vite: production build | `apps/react-vite/package.json:8`, `.github/workflows/react-vite-ci.yml:29` |
| `yarn --cwd apps/react-vite test-e2e` | react-vite: Playwright smoke test; needs `.env` from `.env.example-e2e` and installed browsers | `apps/react-vite/package.json:11`, `.github/workflows/react-vite-ci.yml:47-54` |

## Tasks
- [x] **T-001** [react-vite] Add `MAX_COMMENT_LENGTH` and `COMMENT_TOO_LONG_MESSAGE` as exported constants and add `.max(MAX_COMMENT_LENGTH, COMMENT_TOO_LONG_MESSAGE)` after the existing `.min(1, 'Required')` on `body`. Do not trim, transform or refine the value.
  - Files: `apps/react-vite/src/features/comments/api/create-comment.ts`
  - Covers: AC-003, AC-006, AC-008, AC-009, AC-011, AC-013, EC-01, EC-02, EC-04, EC-05, EC-06, NFR-02
  - Check: `yarn --cwd apps/react-vite check-types`, `yarn --cwd apps/react-vite lint` and `yarn --cwd apps/react-vite test --run` pass
- [x] **T-002** [react-vite] In `CreateComment`, derive the length from `watch('body')`, pass the limit error to `Textarea` while the length is above the limit (otherwise `formState.errors['body']`), and render the counter after `Textarea` as described in Design. Link it with `aria-describedby` and `React.useId()`; use `cn` from `@/utils/cn` for the over-limit colour. The counter gets no `role`, `aria-live` or `aria-label`. Do not add `maxLength`, change the form `mode` or change the Submit button.
  - Files: `apps/react-vite/src/features/comments/components/create-comment.tsx`
  - Covers: AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-010, AC-013, AC-014, AC-015, AC-016, AC-017, EC-01, EC-02, EC-03, EC-04, EC-05, EC-07, NFR-01
  - Check: `yarn --cwd apps/react-vite check-types`, `yarn --cwd apps/react-vite lint`, `yarn --cwd apps/react-vite test --run` (including the unchanged `discussion.test.tsx`) and `yarn --cwd apps/react-vite build` pass

## Test plan
**Suite:** Vitest with Testing Library and MSW, in the new file `apps/react-vite/src/features/comments/components/__tests__/create-comment.test.tsx`, placed and named like `login-form.test.tsx` (Context 12). Render `<CreateComment discussionId="..." />` with `renderApp`, then open the drawer.

Notes for the author:
- Put long text in with `userEvent.click(field)` and `userEvent.paste(text)`; typing 500 characters is slow.
- Record requests by overriding the `POST` handler for the `/comments` URL under `env.API_URL` with `server.use(...)`, using `server` from `@/testing/mocks/server`; the original handler is at `RV/src/testing/mocks/handlers/comments.ts:75`. Handlers are reset after each test (`RV/src/testing/setup-tests.ts:25`).
- The drawer has two "Close" buttons (`RV/src/components/ui/form/form-drawer.tsx:59-63`, `RV/src/components/ui/drawer/drawer.tsx:67-70`); close it with Escape.

| ID | Items | Test |
|---|---|---|
| CT-1 | AC-001, AC-014, AC-017, EC-07 | Open: counter reads `0 of 500 characters used`, field has accessible name `Body` and the counter as accessible description. Enter text, close, reopen: field empty, counter at 0. |
| CT-2 | AC-002, AC-004, AC-006, AC-007, AC-014 to AC-017, EC-01, EC-02, NFR-01, NFR-02 | Paste 500: no alert, counter without `text-red-500`. Type one more: alert with the limit message, counter reads 501 with `text-red-500`, accessible name still `Body`. Type another: the alert is the same element with the same text. Delete back to 500: alert gone, colour back. The counter has no `aria-live` or `role`. |
| CT-3 | AC-002, AC-003, EC-04, EC-05 | `'a b\nc'` counts 5. 250 emoji of two code units count 500 with no message; one more gives 502 and the message. |
| CT-4 | AC-005, AC-008, AC-009, AC-010, EC-02, EC-03 | Paste 501, Submit is enabled, click it: no request recorded, drawer open, text unchanged, one alert. Paste 10,000: the value is complete and the counter reads `10000 of 500 characters used`. |
| CT-5 | AC-011, EC-01, EC-06 | Exactly 500 characters: one request with the exact `body` and `discussionId`, drawer closes. A whitespace-only comment is sent unchanged. |
| CT-6 | AC-012, EC-08 | Handler returns 500: the error notification appears, drawer stays open, text unchanged. |
| CT-7 | AC-013 | Submit empty: alert "Required", no request. Before any submit, typing and clearing shows no "Required". |

**Regression:** `discussion.test.tsx` and `smoke.spec.ts` must pass without edits; they prove AC-017 for existing selectors.

**Not worth an automated test:**
- NFR-03: a statement about what is not enforced; there is no code to test.
- The spoken output for AC-015 and AC-016: jsdom shows roles and attributes only. Check once by hand with a screen reader: cross 500, keep typing, go back under.
- A separate schema unit test or a new e2e test: CT-3 to CT-7 exercise the schema through the form.

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Some screen readers may announce a changed accessible description while the field has focus, which would conflict with AC-016 (`inferred`, not tested) | Low to medium | Medium: noisy typing | Manual check above. If it happens, report it to the spec author, since AC-014 requires the counter in the description. |
| A later wording change puts "body" in the counter or message and breaks existing selectors | Low | Low: tests fail visibly | Constraint above; the regression tests catch it. |
| The limit error exists twice (derived and from the schema) and the two drift | Low | Low | Both use the same constants; CT-4 expects a single alert. |
| `text-red-500` on a white background may have low contrast for small text (`inferred`) | Medium | Low | The colour is the existing form error colour, and the message also carries the state (NFR-01). Changing it is outside this spec. |

## Deviations
None
