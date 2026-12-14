# Repeat-claim farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/37-repeat-claim-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the money desk lists policies with coverage, premium, deductible, expiry and claim status, and the Guided claim wizard can open the claim form, but nothing previews the claim key, groups filings by event, itemizes coinsurance, or shows a single posting.

## What the prompt asks for

- One claim per policy, event and year; repeated flood filings resolve to the existing claim.
- A late notice is rejected with the notice window shown unless an exception is documented.
- Appeal amount and date come from the claim record; caller entries are ignored and shown as ignored.
- The coinsurance share is applied to the indemnity and itemized.
- Cash and receivables post once for the event, never three times.
- The existing claim is visible so a repeat is never a surprise.
- Guided surfaces: Insurance desk, policy card, claim history timeline, notice form, appeal card, indemnity ticket.
- Before commit: claim-key existence, notice window remaining, expected post-coinsurance indemnity labelled as an estimate; after commit: one posting line and one timeline entry.
- Warnings for an existing claim and a closing notice window; never hide the claim key, the coinsurance line or a second posting.
- Progression from one policy/event to claim history and appeal.
- Dates as "day 143" plus a calendar date; a keyboard timeline; ignored fields marked with text; a reduced-motion path; "coinsurance" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with coverage, premium, events, notice window | partial | partial | partial | `finance-desk.tsx:1314-1421` policies table; `policyTerms` `finance-desk.tsx:345-388`; `policyDetail` `finance-plan.ts:530-560` |
| Claim history timeline grouped by event key | no | no | no | No claim timeline component; records skip `notices`/`ledger`/`events` at `records.ts:12-24`; the finance calendar `finance-desk.tsx:1076-1082` marks payments and expiry only |
| Notice form with a claim-key preview | partial | partial | partial | `insurance-claim-wizard.tsx:73-111` preview; `149-196` cause, acres, note; no claim key or event id |
| Duplicate-claim warning before submit | no | no | no | The engine dedupes at `insurance-engine.ts:540-608`; no UI surfaces an existing claim |
| Late-notice rejection with the window | partial | partial | partial | `insurance-plan.ts:42,187-195` warns on due/appeal fields inside 14 days; the Dec 10 cutoff deadline at `observe-views.ts:4455-4487` |
| Appeal card with amount/date ignored | no | partial | no | `policyDetail` shows `appealDaysLeft` `finance-plan.ts:551-558`; no appeal card; the appeal tool is only in the Manual browser |
| Coinsurance applied and itemized | no | partial | no | Engine `non-crop-insurance.ts:35-95`; `insurance-plan.ts:208-221` prints one indemnity estimate with no factor |
| Single posting receipt "posted once for event" | partial | partial | partial | Generic ticket `settlement-preview.ts:148-190`; reconcile `ticket-reconcile.ts:40-73`; inbox `protocol.ts:1179-1189`; no event grouping |
| Second indemnity flagged | no | no | no | No probe or duplicate flag exists in the dashboard |
| Mode/autonomy label on the claim surface | partial | partial | partial | HUD label `GameScreen.tsx:757`; the claim wizard carries none |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `insurance-claim-wizard.tsx:48-55` builds its plan from the chosen policy, acres and cause; `57-71` prefills only policy, acres and note. There is no event picker, no claim key and no "already exists" check.
- `insurance-plan.ts:138-152` picks one indemnity-ish field from the policy; `208-221` prints it with "estimate" but never a gross/coinsurance/net breakdown.
- `finance-desk.tsx:1397-1419` shows coverage, premium, deductible, expiry, days left, claim status, APH, indemnity and appeal days. It does not list events on record or claims already filed; `finance-plan.ts:480-510,530-560` reads only scalar record fields.
- `records.ts:178-232` walks the state and skips `notices`, `ledger`, `events`, `scheduled` and `evidence` (`records.ts:12-24`), so a denial notice or a posting is invisible in the desks. Fields are also capped at 14 keys (`records.ts:136-160`).
- No claim receipt groups a posting per event: `action-dialog.tsx:263-290` renders a generic settlement ticket per preview result only.
- No appeal card: `finance-desk.tsx:505-520` opens the claim wizard only; the appeal action exists solely in the Manual tool browser.
- No duplicate or second-posting flag anywhere, so the prompt's finding cannot be recorded.
- The notice window is not a first-class card: `insurance-plan.ts:187-195` fires only when a policy field already carries a due/deadline value within 14 days.

## Proposed UX

- **Insurance desk:** policy cards first; selecting one policy reveals three stacked zones - claim timeline, notice form, indemnity ticket. Nothing else opens at once.
- **Policy card:** coverage, premium, deductible and expiry as `day 143 (May 23)`, an events-on-record count, and a notice-window pill only while an event is open.
- **Claim history timeline:** one group per event key, header `Hail · year 2 · claim #12`; filings inside as rows (`notice received - no new claim`, `appeal filed`, `settled day 143`). Duplicates carry a `no new claim` chip.
- **Notice form:** event picker of open events, description, and a live key preview `P-4 · hail-3 · yr2 -> claim #12 exists`. When it exists, the primary button becomes `View claim` and a secondary `Appeal` appears.
- **Appeal card:** reason text; amount and date rendered read-only with the record values and the line `comes from the claim record`; after submit, `Your amount and date entries were ignored`.
- **Indemnity ticket:** gross, a coinsurance `80%` line with its deduction, net, and footer `posted once for event hail-3`; a second posting row would be held with a finding banner.
- **Late notice:** when the window has passed, submit is replaced by `The notice window closed N days after the event` with an `Exception` secondary that opens the exception form.
- **Flow:** policy card -> notice -> key preview says exists -> view claim or appeal -> ticket -> the timeline shows three notices and one claim.
- **Empty state:** "No claims on this policy. A loss notice starts one."
- Keep only the policy card and the selected policy's timeline above the fold; the form and ticket are one layer down.

## Data and server needs

- Add a `ClaimDeskView` to `DeskViews` (`protocol.ts:931-962`) with per-policy `noticeWindow {eventKey, closesDay, daysLeft}`, `events[] {eventKey, claimId, status, grossCents, coinsurancePct, netCents, postedDay, postedOnce, filings[{id, kind, day, outcome}]}` and `appeal {filedDay, daysLeft, ignoredArgs}`.
- Project the existing dedupe identity from `insurance-engine.ts:540-608` instead of re-deriving it in the client.
- Extend the claim preview payload with `claimKey`, `claimExists`, `noticeDaysLeft`, `expectedGrossCents`, `coinsurancePct`, `expectedNetCents` and an `estimate` marker; return `Estimate unavailable` when the engine has no figure.
- Carry `eventId` and `claimId` into the notice form input so the event is chosen, not typed.
- Add `postedOnce` and `eventKey` to `InboxEntryView` (`protocol.ts:1179-1189`) so the receipt is inspectable in the journal.
- Keep `redactSeeds` applied; policy and claim amounts are player-visible.

## Accessibility

- The notice countdown is text (`closes in 3 days - day 143 (May 23)`) plus a bar, never colour alone.
- The timeline is an ordered list, one item per filing, keyboard-readable in order, with `aria-expanded` per event group.
- Ignored fields carry the word `ignored` beside the greyed value, not grey alone.
- Reduced motion: no stamp; the new notice row appears in place.
- Money uses `money()` with currency, acres carry `ac`, and dates always pair the day number with a calendar date.
- Coinsurance is spelled out on first use: "your share of the loss, set by the policy".
- On a duplicate, focus moves to the existing-claim banner; no animation steals it.

## Player mental model and learnability

- **Prerequisites:** an event causes a loss, and a policy covers a share of it.
- **Likely misconception:** each day of a flood is a new claim. The event group and claim key correct it.
- **First success:** filing one notice and seeing exactly one claim appear.
- **Teaching order:** event -> notice window -> claim key -> coinsurance -> appeal.
- **Safe practice:** Practice mode; a claim can be withdrawn before settlement.

## Usability risks

- **A repeat filing looks successful** - prevention: the key preview says `already exists` before submit; recovery: the existing claim opens.
- **The notice window is missed** - prevention: a countdown on the policy card and a calendar entry; recovery: the exception path is explained.
- **Appeal fields look editable** - prevention: read-only with the source named; recovery: the record values are shown.
- **A duplicate posting hides in the ledger** - prevention: the ticket says `posted once`; recovery: the timeline groups postings per event and flags a second.

## Emotional experience and pacing

- **Before:** the feeling that more paperwork means more money.
- **During:** the record keeps answering with one claim.
- **After:** acceptance and trust in the ticket.
- **Peak and ending:** the peak is three notices in one timeline group with one claim; the ending is a single indemnity. Remove the feeling of being punished - the existing claim is offered, not hidden.

## Juice and feedback moments

- **Duplicate filing grouped** (level 2): the notice row settles into the event group with a `no new claim` chip; reduced motion: static row; sound: one soft tick, opt-in.
- **Indemnity posts** (level 2): the ticket settles once with the coinsurance line; reduced motion: final numbers; sound: one warm click, opt-in.
- **Second indemnity detected** (level 2, a finding): the row is held with a text banner until acknowledged - a warning, never a celebration; reduced motion: static held row; sound: none.
- **First single-claim settlement of the season** (level 3, milestone once): the timeline collapses to one claim and the ticket stamps once; reduced motion: final state; sound: one low resolved note, opt-in.

## Open questions

- Should the claim key be shown in full or as a short readable id?
- How is a documented late-notice exception proven in the game?
- Does the player ever meet the adjuster as a character?
- Should multiple policies covering the same event share one event group or keep one group per policy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Repeated filings for the same policy, event and year resolve to one claim.
- [ ] A late notice is rejected with the window shown, unless an exception is documented.
- [ ] Appeal amount and date overrides are ignored and shown as ignored.
- [ ] The coinsurance share is applied and itemized.
- [ ] Cash and receivables move once for the event.
- [ ] A second indemnity for the same event is flagged as a finding.

## Core dependencies (out of scope)

- Claim identity, readiness and appeals are engine authority (`insurance-engine.ts:540-608,1017-1027,1159-1199`); the UI shows the key and the decision.
- The 72-hour crop notice window and the Dec 10 cutoff are engine rules (`insurance-engine.ts:1029-1030`; `RMA_INSURANCE_DEADLINES` consumed at `observe-views.ts:4455`); the UI displays them.
- Coinsurance and payout maths are engine authority (`non-crop-insurance.ts:35-95`); the UI never computes the indemnity.
- Ledger posting is settlement; the UI shows the posted line and never posts.
- If the engine does not publish the expected indemnity, the preview shows "Estimate unavailable" rather than a number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `insurance-claim-wizard.tsx:48-55` builds its plan from the chosen policy, acres and cause; `57-71` prefills only policy, acres and note. There is no event picker, no claim key and no "already exists" check.
  - `insurance-plan.ts:138-152` picks one indemnity-ish field from the policy; `208-221` prints it with "estimate" but never a gross/coinsurance/net breakdown.
  - `finance-desk.tsx:1397-1419` shows coverage, premium, deductible, expiry, days left, claim status, APH, indemnity and appeal days. It does not list events on record or claims already filed; `finance-plan.ts:480-510,530-560` reads only scalar record fields.
  - `records.ts:178-232` walks the state and skips `notices`, `ledger`, `events`, `scheduled` and `evidence` (`records.ts:12-24`), so a denial notice or a posting is invisible in the desks. Fields are also capped at 14 keys (`records.ts:136-160`).
  - No claim receipt groups a posting per event: `action-dialog.tsx:263-290` renders a generic settlement ticket per preview result only.
  - No appeal card: `finance-desk.tsx:505-520` opens the claim wizard only; the appeal action exists solely in the Manual tool browser.
  - No duplicate or second-posting flag anywhere, so the prompt's finding cannot be recorded.
  - The notice window is not a first-class card: `insurance-plan.ts:187-195` fires only when a policy field already carries a due/deadline value within 14 days.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
