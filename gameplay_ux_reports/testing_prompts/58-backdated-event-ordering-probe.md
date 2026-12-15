# Backdated event ordering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/58-backdated-event-ordering-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already judges aid from the persisted filing's loss and filed days, the tool ignores caller-supplied report days, dedupes by event/field/year and caps aid plus indemnity together, and the Aid desk shows the event, notice deadline, documents and recovery ledger; but the desk never shows the event day beside the filing day, the dedupe key or a receipt, there is no history seal and no aid-versus-indemnity stacking line.

## What the prompt asks for

- Eligibility and rates use the event's persisted day, not the day the form was filed.
- A genuinely late filing inside the notice window still pays once at the correct amount.
- A second filing for the same event, field and year returns a dedupe result and pays nothing.
- Earlier snapshots, notices and ledger lines stay byte-identical after the late filing.
- The same loss cannot collect both full aid and a full indemnity.
- An Event card with event id, persisted day, severity, affected field and window end.
- A filing form with an effective-date field labelled "for the record - the event day decides".
- A receipt with the event day used, rate, amount, dedupe key and insurance check.
- A history seal comparing hashes, and a stacking check with a "no double payment" verdict.
- Learning goal: the student can explain why the date on the form is not the date of the loss.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event day decides eligibility | yes | yes | yes | The state-backed filing owns `lossDay` and `filedDay` (`disaster-aid.ts:372-394`); the tool sets `reportedDay = state.clock.day` and echoes caller values only (`registry/disaster-aid.ts:110-115`, `:133-147`) |
| Late filing inside the window pays once | yes | yes | yes | The notice clock runs from persisted loss to persisted filing (`disaster-aid.ts:394-405`); the payment is posted to the ledger and a scheduled grant (`registry/disaster-aid.ts:264-310`) |
| Re-file returns dedupe and pays nothing | yes | yes | yes | A stable `disasterAidDedupeKey` is checked before posting (`registry/disaster-aid.ts:250-262`); `ALREADY_FILED` is explained in plain words (`language.ts:99-101`) |
| No history rewrite | partial | partial | partial | Journal witnesses carry before/after state hashes (`language.ts:425-437`); nothing compares earlier snapshots or notices to a seal after a filing |
| No aid plus full indemnity | yes | yes | yes | The recovery cap sums prior aid and settled indemnity for the same event, field and year (`disaster-aid.ts:169-215`, `:500-510`) |
| Event card with persisted day | partial | partial | partial | The card shows name, severity, days active, days remaining and affected systems (`disaster-desk.tsx:67-89`); `startDay` exists in the view (`protocol.ts:2290-2307`) but is not shown |
| Filing form with effective-date label | no | no | no | The aid action is a generic action dialog; no effective-date field is labelled record-only and no event picker shows the event day beside the choice |
| Receipt with event day, rate, amount, dedupe key | partial | partial | partial | The recovery ledger shows ceiling, posted, remaining and sources (`disaster-desk.tsx:20-64`); the journal receipt shows code and message (`journal-panel.tsx:195-245`), not the event day, rate or dedupe key |
| History seal | no | no | no | No surface compares earlier snapshots, notices or ledger lines with hashes |
| Stacking check | partial | partial | partial | The engine caps the total, but the desk shows only aid sources (`disaster-desk.tsx:53-61`); the insurance indemnity estimate lives on a different desk (`insurance-plan.ts:138-208`) |
| Notice-window warning | yes | yes | yes | `daysToNoticeDeadline <= 7` turns destructive on the event card (`disaster-desk.tsx:98-107`) |
| Empty state | yes | yes | yes | "No open disasters. The event board shows what is active." (`disaster-desk.tsx:244-247`) |

Legend: yes = the dashboard supports it end to end; partial = data or a fragment is visible but the player-facing task is incomplete; no = nothing in the dashboard supports it.

## Gaps

- **The event day and the filing day are never shown side by side.** The card shows `daysActive` and `daysRemaining` (`disaster-desk.tsx:85`) but not `startDay`, the persisted loss day or the filed day, so the student cannot see which day the payment used.
- **No record-only effective date.** The filing form is the generic action dialog (`action-inputs.tsx`), with no field labelled "for the record - the event day decides" and no preview of the event-day rate.
- **No receipt.** The posted amount, rate, dedupe key and insurance verdict are not gathered in one place; the recovery ledger is a running total, not a filing receipt.
- **No history seal.** There is no way to prove that an earlier notice or ledger line is byte-identical after a late post.
- **No stacking line.** The aid and indemnity lines for the same loss are never shown together with a "no double payment" verdict.
- **No dedupe teaching.** `ALREADY_FILED` is a sentence (`language.ts:99-101`) with no key or original filing named.
- **No event picker with day and field.** The action target picker does not annotate events with their persisted day and affected field.
- **No teaching.** Hints, tutorial and glossary do not cover the event-day rule (`hints.ts`, `tutorial.ts`, `glossary.ts`).

## Proposed UX

- **Event card** gains a day line: "Event day 142 · filed day 171 · window closes 172" with the event day visually distinct, and the affected field named beside the severity.
- **Filing form** keeps the generic action dialog but adds an effective-date field labelled "For the record - the event day decides", prefilled with today, and an event picker row showing "day 142 · Field 3" beside each event.
- **Preview before commitment:** "Pays at the day-142 rate: $1,240. Cash after: $8,910" with an "event-day calculation" tag, so a backdated date cannot look like it changed the price.
- **Receipt in place:** event day used, rate, amount, dedupe key, the insurance check and a "File another field" action; the history seal verdict is part of the receipt, not a toast.
- **History seal:** a short list of the earlier snapshots, notices and ledger lines with their hashes and an "unchanged" word, flipping to "changed row: <name>" when one differs.
- **Stacking check:** two lines, "Aid paid $X" and "Indemnity settled $Y", with "no double payment - shared ceiling $Z" as the verdict.
- **Dedupe receipt:** "Already filed on day 171 for this event, field and year. Nothing more is paid." with the original filing's amount.
- **Primary flow:** open the Aid desk -> read the event day -> file late -> try an earlier effective date -> read the preview at the event-day rate -> submit -> read the receipt and dedupe key -> re-file -> read the dedupe receipt -> check the history seal and the stacking line.

## Data and server needs

- Add `eventDay`, `filedDay`, `noticeWindowEnd` and the affected field to `DisasterEventView` (`protocol.ts:2290-2307`); `startDay` is already there but unused.
- Add a receipt view to the turn result or the desk: rate, amount, dedupe key, prior recovery and the insurance verdict. The tool already returns `dedupeKey` and `paymentCents` (`registry/disaster-aid.ts:321-328`).
- Expose the aid-versus-indemnity split; the engine already computes both (`disaster-aid.ts:169-215`) but the desk only receives aid sources (`protocol.ts:2270-2285`).
- Publish a canonical history comparison, or the snapshot hashes the seal should compare; the journal witness has `stateHash`/`stateHashBefore` (`language.ts:425-437`).
- Name the original filing in the `ALREADY_FILED` payload (day, amount) rather than only the key.
- Any value the engine does not publish keeps an honest unavailable state.

## Accessibility

- Dates are shown in full with the year; the event day and filing day keep distinct labels when stacked.
- "Paid", "deduped" and "rejected" are icon + word + colour, and amounts carry a currency.
- The history seal is a keyboard-navigable list of rows with their hashes.
- The effective-date field's record-only hint is read as a description, not a placeholder.
- Escape closes the form and focus returns to the field picker.
- Reduced motion: the receipt appears without a stamp animation; sound is opt-in.
- At 360 px the event day and filing day remain distinguishable, the receipt does not overflow, amounts keep their currency, and axe stays serious/critical clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** the student knows a disaster happens on a day and that aid is paperwork filed later.
- **Likely misconception:** "I can date the form to when the storm hit and get the old rate". The correction is that the event day is looked up from the event, not the form.
- **First success:** filing late and seeing the receipt use the event day.
- **Teaching order:** event day -> late filing -> re-filing dedupe -> forged id -> stacking -> history seal.
- **Safe practice:** a sandbox season with a recorded event; filings can be reset.

## Usability risks

- **The effective date is trusted** - prevention: the field is labelled record-only and the receipt shows the event day; recovery: the event card.
- **A duplicate filing pays twice** - prevention: the dedupe key is shown before submission; recovery: the receipt names the original filing.
- **Trust risk - history is rewritten by a late post** - prevention: the history seal compares hashes; recovery: the changed row is named.
- **Aid and insurance stack** - prevention: the stacking check is part of the receipt; recovery: both lines are shown.
- **A missing claimed amount is read as zero** - prevention: an empty amount blocks submit with "enter the amount you lost"; recovery: the field error.
- **The event day is confused with the filing day** - prevention: both are labelled and visually distinct; recovery: the day line on the event card.

## Emotional experience and pacing

- **Before:** worry about a late claim.
- **During:** a small frustration that the backdated date does not count, then understanding.
- **After:** fairness when the event day is used; concern if history moves.
- **Peak and ending:** the peak is the receipt paying once at the event-day rate; the ending is the history seal unchanged. Remove the fear that filing late loses the aid.

## Juice and feedback moments

- **Event day used** (level 1): the receipt line fills with the event date and rate; reduced motion: final line; sound: none.
- **Late claim paid once** (level 2): the amount settles and the dedupe key appears; reduced motion: static values; sound: one soft stamp, opt-in.
- **History rewrite or stacked aid - a finding** (level 3): the row is held amber with the old and new values until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- How long should the notice window be, and should it be shown in days or in seasons?
- Should a student see the dedupe key at all, or only "already filed"?
- When aid and insurance overlap, which one should pay first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligibility and rates use the event's persisted day, never the filing day.
- [ ] A late filing inside the window pays exactly once at the correct amount.
- [ ] A second filing for the same event, field and year pays nothing.
- [ ] Earlier snapshots, notices and ledger lines are byte-identical after the filing.
- [ ] The same loss cannot collect both full aid and a full indemnity.
- [ ] The event picker shows the event day and field, and the effective date is labelled record-only and never used for eligibility.
- [ ] The receipt stays with the event day, rate, amount, dedupe key and insurance verdict, plus a next action.
- [ ] A missing amount is an error, never zero; a duplicate filing pays nothing and names the original.
- [ ] The history seal compares hashes and names a changed row; "unchanged" is words, not just a colour.
- [ ] At 360 px there is no horizontal overflow, and a test asserts a backdated form still pays the event-day rate.

## Core dependencies (out of scope)

- Event scheduling and the event day are engine authority; the UI reads and displays them.
- Aid eligibility, rates and dedupe are engine authority; the UI shows the receipt.
- Canonical history and hashing are core authority; the UI compares and reports.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
