# Worker illness and reassignment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree publishes the absence state and the recovery path more clearly than the earlier audit credited: crew cards show `Ill`/`Injured` badges and readiness bands (`src/_astro/src/components/game/people-desk.tsx:73-101,317-372`), work orders show status, progress, paused reason and an `operator not qualified` refusal (`src/_astro/src/components/game/work-orders-desk.tsx:110-145`), and the crew plan exposes `absenceReason`, `reassignable` and `absenceHints` — "Open tasks held by injured, ill or on-leave workers, listed as reassignable" (`src/_astro/src/game/crew-plan.ts:437-474`). What is missing is the actual reassignment surface: no assignment drawer with grouped availability, no reassign preview showing carried-over progress and one wage line, no absence record with return day, and no recovery notice. The state is legible; the day that absorbs a sick day is not yet playable.

## What the prompt asks for

- Fair illness: for a fixed seed, onset is deterministic and replay shows the same absence.
- Absence bounded and remembered: unavailable for a stated, persisted number of days, returns on the stated day.
- Assignment respects availability: assigning to the ill hand is refused without changing the order, naming who is unavailable until when.
- Reassignment clean: one transaction moves the order to another qualified hand — no duplicate completion, lost progress or double wage.
- Recovery restores: the Night pass clears an expired absence and updates status and notice.
- Record consistent: notices, worker status and state summary agree across illness and recovery ticks.
- Show a deal before commitment: carried-over progress, wage before/after and new finish day.
- End reassignment in an in-dialog receipt with one wage line and "view order history" showing one completion.
- Keep sick hands in the list but disabled with a visible reason and return day; default replacement is never disabled.
- Keep an unknown duration as "return day not yet known", never zero days.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = some of it exists; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew roster with status chips and skills | partial | partial | no | Crew cards with skill, wage, fatigue, morale, Ill/Injured badges, readiness (`people-desk.tsx:73-101,292-400`) |
| Illness onset deterministic for a seed | no | partial | partial | Absence flags are published (`crew-plan.ts:239-240,461-462`); no seeded-roll explanation on a surface |
| Absence with duration and return day | partial | partial | no | `timeOffDays` and a day-ring gauge (`people-desk.tsx:95-98,302-305,345`); no "sick until day 22, in 3 days" record |
| Assignment refused for ill hand, order unchanged | partial | yes | partial | `operatorQualified === false` refusal text (`work-orders-desk.tsx:140-141`); no ill-hand-specific refusal card |
| Reassignment with carried progress and one wage | no | partial | no | `absenceHints` lists reassignable open tasks (`crew-plan.ts:471-474`); no reassign dialog or wage line |
| Order progress visible, not restarted | partial | yes | no | Progress bar and status groups (`work-orders-desk.tsx:97,124,222-320`) |
| Assignment drawer with grouped availability | no | no | no | No drawer; work-order rows are read-only cards (`work-orders-desk.tsx:110-145`) |
| Recovery notice and status restore | no | partial | no | Recovery is engine/Night behaviour; no client recovery notice surface |
| Absence record with source described honestly | no | partial | no | No absence record card; crew-plan helper reads flags from records (`crew-plan.ts:449-467`) |
| Sick hand disabled in place with reason | partial | no | no | Ill badge on crew card (`people-desk.tsx:318`); no grouped picker where a sick hand is disabled with return day |
| Unknown duration labelled, not zero | partial | partial | no | Day ring is omitted when unknown (`people-desk.tsx:345`); no "return day not yet known" text |
| In-dialog receipt with "view order history" | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no one-wage/progress-carried lines |
| Deal before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no progress/wage/finish-day block; some tools cannot be previewed (`:427-428`) |
| Keyboard, icon+word, 360 px | partial | partial | no | Focus trap (`action-dialog.tsx:166`); raw order.id and worker id printed (`work-orders-desk.tsx:117,306`, `people-desk.tsx:324`) |

## Gaps

- **No assignment/reassignment drawer.** Work orders are read-only rows (`work-orders-desk.tsx:110-145,297-320`); the `absenceHints` helper only lists reassignable tasks (`crew-plan.ts:471-474`) and no dialog performs the move.
- **No wage/progress receipt.** Nothing shows carried-over progress, one wage line or a single completion, so the core "no duplicate, no double wage" promise cannot be evidenced in the UI.
- **No absence record or recovery notice.** `timeOffDays` and a day ring exist (`people-desk.tsx:95-98,345`), but there is no onset/duration/return card or a morning notice when the hand returns.
- **No deterministic-seed teaching.** The engine owns the Night roll; no surface says "for this seed the same absence replays".
- **Consistency surface absent.** There is no card that cross-checks status, order history and notices; the prompt's "surface the inconsistency" rule has no client owner.
- **Raw ids on surfaces.** Order rows print `order.id` (`work-orders-desk.tsx:117,306`) and crew cards print `worker.id` in monospace (`people-desk.tsx:324`), where names/summaries are required.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **Keep the People desk and Work orders desk**; add an assignment drawer opened from an order row, not a new desk. Reuse the existing roster (`people-desk.tsx:292-400`) and order rows (`work-orders-desk.tsx:110-145`).
- **Crew roster:** keep status chips and skills and add a `Sick until day 22 · in 3 days` line under an ill hand's name; show the absence record source ("seeded Night roll") in words. When duration is unpublished, say "return day not yet known", never 0 days.
- **Assignment drawer:** grouped single select (Available / Sick / Off shift), hands sorted by fit, sick hands visible but disabled with reason and return day; the order picker lists orders by crop and field in words, not `order.id` (`work-orders-desk.tsx:117`).
- **Refusal card:** "Jordan is sick until day 22. The order was not changed. Pick another hand or wait." with both choices; the ill hand stays listed with the reason.
- **Reassign preview and receipt:** one block with remaining work that carries over, wage before/after with pay period, and the new finish day; the in-dialog receipt repeats them with one wage line and a "view order history" link showing the single completion (`action-dialog.tsx:476-506`).
- **Recovery notice:** "Jordan is back. Availability restored on day 22." in the journal/inbox, linking to the roster, with the day-ring and status updated (`people-desk.tsx:345`).
- **Primary flow:** People desk -> status chip -> Work orders -> assignment drawer -> refusal or reassign -> receipt -> order history -> recovery notice. AI cockpit gets a rejection-code/reassign-delta view; Manual keeps the schema forms.

## Data and server needs

- Publish per-order assignee state, qualified/available flags and a worker-grouping field so the drawer can disable sick hands in place; reuse `crew-plan.ts:437-474` helpers rather than reconstructing them.
- Publish absence duration and expected return day, plus an explicit `not yet known` state when the Night roll has not posted a duration.
- Publish one-time reassignment and single-wage facts on `TurnResultView` so the receipt can say "progress carried over; one wage" without client inference.
- Publish a recovery notice and absence record source; keep `redactSeeds` (the seed itself is not needed to show a deterministic roll in words).
- Prefer names over the monospace `worker.id`/`order.id` currently printed (`people-desk.tsx:324`, `work-orders-desk.tsx:117,306`).
- Reuse glossary `fatigue` and the overtime/no-show terms (`glossary.ts:567,621`) and add first-use explanations for "ramp", "PPE" and "sick until".

## Accessibility

- Keyboard path: People desk -> crew row -> Work orders -> assignment drawer -> grouped worker list -> preview -> receipt -> order history, focus returned to the queue row after a refusal (`action-dialog.tsx:166,282-284`); provide an explicit dismiss because Escape is gated (`:262-271`).
- Status is icon + text + colour: available, sick, recovering — never a red dot alone; disabled sick hands are still announced with their return day.
- Return day is a date and a relative count ("in 3 days"), both shown; wage numbers in tabular figures with the pay period named.
- At 360 px the drawer is a one-column bottom sheet with sticky confirm and no horizontal overflow; 44 px touch targets, axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** work takes a person and a skill, and people can be unavailable.
- **Likely misconception:** reassigning restarts the order or pays twice. Correction: the preview shows carried-over progress and the single wage, and the order history shows one completion.
- **First success:** cover a sick hand's order and see it finish on the same day it would have.
- **Teaching order:** status chip -> refusal -> reassign -> absence record -> recovery notice. Reuse `absenceHints` (`crew-plan.ts:474`) as the teaching trigger and glossary `fatigue` (`glossary.ts:567`).
- **Safe practice:** practice mode; reassignment reversible by pausing the order; nothing lost.

## Usability risks

- **The order silently duplicates** - prevention: preview states "progress carries over; no second completion"; recovery: order history shows one completion.
- **The ill hand assigned anyway** - prevention: hand disabled with reason; recovery: refusal keeps order unchanged.
- **The wage double-posts** - prevention: preview shows one wage line; recovery: payroll receipt linked.
- **The return day misread** - prevention: date and countdown both shown; recovery: absence record is the single source.
- **A sick hand appears simply missing** - prevention: sick hands stay in the list, disabled, with "sick until day 22"; recovery: refusal names the hand and keeps the order unchanged.
- **Unknown duration read as zero days** - prevention: "return day not yet known", not "0 days"; recovery: record updates when the engine posts.

## Emotional experience and pacing

- **Before:** a calm routine, with care for the crew.
- **During:** a small problem-solving beat - who is out, who can cover, what it costs.
- **After:** relief that the day absorbed the absence; fairness when the hand returns on time.
- **Peak and ending:** order completing under its new hand with no loss; the ending is the recovery notice. Remove blame from the ill hand - the card is about coverage, not fault.

## Juice and feedback moments

- **Illness notice** (level 2): calm amber card names hand, day and affected orders; reduced motion: static card; sound: one low note, opt-in.
- **Order reassigned** (level 1): queue row shows new hand and unchanged progress; reduced motion: static row; sound: none.
- **Recovery** (level 3, milestone): roster chip flips to available and calendar clears the absence once; reduced motion: static flip; sound: short warm chime, opt-in.

## Open questions

- Should an absence ever last long enough to force a hiring decision, or is that a different feature?
- Do students learn more from a refusal or a disabled option with the reason visible?
- Should illness be a seeded roll the player can replay, or a scenario the teacher sets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fixed seed produces the same onset and return day on replay.
- [ ] Assigning to an ill hand is refused and leaves the order unchanged.
- [ ] Reassignment moves the order once: one completion, one wage.
- [ ] Recovery restores availability on the stated day and updates the notice.
- [ ] Any disagreement between status, history and notices is surfaced, not hidden.
- [ ] Hands and orders are picked by name and summary, not the raw `worker.id`/`order.id` (`work-orders-desk.tsx:117`, `people-desk.tsx:324`).
- [ ] The reassign preview shows carried progress, wage before/after with pay period and new finish day; the receipt repeats them.
- [ ] Sick hands are disabled in place with a visible reason and return day, and the default replacement is never disabled.
- [ ] An unknown duration reads "return day not yet known", never 0 days.
- [ ] The 360 px drawer is a one-column bottom sheet with no horizontal overflow and axe clean with the drawer open.

## Core dependencies (out of scope)

- The seeded Night roll that causes illness and the absence duration are engine authority; the UI displays them (`crew-plan.ts:449-467`).
- Availability gating and scheduler assignment are engine behaviour; the UI shows the verdict (`people-desk.tsx:317-318`, `work-orders-desk.tsx:140-141`).
- Wage and ledger effects are finance-system settlement; the UI reconciles them.
- Worker injuries beyond operational staffing scope (owner illness, household, succession) are out of scope.
