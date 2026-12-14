# Advanced reproduction (sync protocols, timed AI, embryo transfer) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/70-advanced-reproduction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine books one paid protocol per herd, resolves timed AI on its published day and runs seeded embryo transfers with donor genetics, but the dashboard has no breeding board, protocol card, AI countdown or transfer sheet, and the only trace of a protocol is a generic breeding line.

## What the prompt asks for

- **See the breeding board:** breedable species, age and condition, open status, pending AI, transfers in flight and the next action per herd.
- **Book protocols honestly:** one paid protocol per herd - `ovsynch`, `presynch` or `co_synch` - with interval, AI date and cost visible before payment.
- **Resolve timed AI:** resolution on the published 7/10/14-day date at Night, not automatically the next Night, with the seeded outcome and the reasons it could fail.
- **Transfer embryos:** a compatible donor and an open recipient, the cost and success chance, and the record on both herds.
- **Follow alerts:** pending and overdue AI, failed conception and the follow-up that enables recovery.
- **Carry to calving:** assisted conceptions enter the same gestation and birth path once, with live births and colostrum reserves.
- **Judge economics:** assisted, failed, repeated and omitted protocols compared by conceptions, births, productive head, fees, cash and NAV.
- **Screens:** breeding board, protocol card, AI countdown card, embryo-transfer sheet, alerts strip, calving handoff card, season summary.
- **Warnings:** AI overdue, protocol already open, herd not breedable, recipient not open, donor and recipient the same herd.
- **Never hide** the fee, the chance band, or why a protocol did not resolve on the next Night; a year-end protocol must say it resolves after the year ends rather than silently compressing.
- **Accessibility:** keyboard path, icon plus word for open/pending/bred/failed, dates and days together, chance as text, reduced motion, plain explanations of protocol, timed AI and embryo transfer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Breeding board with open/pending/bred/calving per herd | partial | partial | partial | Breeding tab shows a reproduction timeline and lifecycle stage (`animals-desk.tsx:722-729`; `herd-plan.ts:241-273`, `:433-467`); no pending-AI or transfer rows |
| Protocol options with interval, AI date and fee | no | partial | no | `SYNC_PROTOCOLS` (`advanced-reproduction.ts:51-71`); tool form `schedule_sync_protocol` (`registry/advanced-reproduction.ts:19-44`); no card and no catalog verb |
| One-protocol-per-herd rule before booking | no | partial | no | Engine refuses a second unfinished protocol (`advanced-reproduction.ts:182-184`); form copy does not state it |
| AI countdown to the exact day | no | no | no | `aiDay`/`aiYearIndex` persisted (`advanced-reproduction.ts:197-202`); nothing reads them in the UI |
| Seeded AI outcome with reasons | no | partial | partial | Night resolution and seeded draw (`advanced-reproduction.ts:262-293`); outcome only in journal/tool result |
| Embryo transfer with donor/recipient pickers | no | partial | no | `transferEmbryo` (`advanced-reproduction.ts:361-470`); tool form only (`registry/advanced-reproduction.ts:46-89`) |
| Alerts strip for pending/overdue AI | no | no | partial | `advancedReproductionAlerts` (`advanced-reproduction.ts:484-530`) merged into observation alerts (`observe-views.ts:4405`); generic alert list only |
| Calving handoff | partial | partial | partial | Reproduction timeline calving-due row (`herd-plan.ts:260-267`); ET writes a `forecastOnly` parturition row (`advanced-reproduction.ts:455-475`) |
| Status read tool surfaced | no | partial | no | `get_advanced_reproduction_status` exists (`registry/advanced-reproduction.ts:91-118`) but has no frontend reference |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No breeding board.** The Breeding tab is a two-column timeline plus lifecycle list (`animals-desk.tsx:722-729`); it has no protocol row, no pending-AI chip, no transfer row and no primary action. The `breed` catalog entry (`action-catalog.ts:273-281`) covers natural service only.
- **Protocols and transfers are not in the action catalog.** There is no `sync` or `transfer` entry among the animal verbs (`action-catalog.ts:208-410`), so the Guided care wizard (`animal-care-wizard.tsx:25-36`) can never offer them. Only the raw tool picker can.
- **The AI day is never shown.** The protocol record persists `startedDay`, `aiDay` and `aiYearIndex` (`advanced-reproduction.ts:188-202`) but no view projects them; the player cannot tell whether the AI resolves in 3 days or 12.
- **The tool description contradicts the engine.** `schedule_sync_protocol` says "Timed AI resolves on the next Night" (`registry/advanced-reproduction.ts:26`) while the Night resolves only at or past the AI day (`advanced-reproduction.ts:262-275`). This is exactly the "booked means bred tomorrow" misconception the prompt warns about, taught by the product itself.
- **The one-protocol rule is invisible until refusal.** `PRECONDITION_FAILED` (`advanced-reproduction.ts:182-184`) has no plain-language mapping in `language.ts:4-30`.
- **The transfer clamp is silent.** The embryo-transfer parturition forecast clamps the due day with `Math.min(365, ...)` (`advanced-reproduction.ts:455-465`) while the AI day rolls into the next year correctly (`:197-202`). A late-year transfer can therefore show a compressed due date without the "resolves after the year ends" label the prompt demands.
- **Donor and recipient are not compared in the UI.** The engine restricts to compatible owned herds, open recipients and distinct donor/recipient (`advanced-reproduction.ts:371-400`), but the form offers plain id inputs and the failure codes are unlabelled.
- **No repeat-and-check follow-up.** A failed AI leaves the herd open with a journal line; nothing offers "Book again" or "Check the herd".
- **No season comparison.** `SeasonRecap` is generic (`season-recap.tsx:50`) and there is no protocol-versus-conception tally.
- **Chance is never labelled.** `syncProtocolConception` combines weather and the protocol efficacy (`advanced-reproduction.ts:269-283`; `livestock-genetics.ts:886-924`), but no chance band is shown before paying.

## Proposed UX

- **Breeding board on the Animals desk** (a tab of its own when a breedable herd exists): one row per herd with species, age/condition gates as chips, status pill (Open, AI pending day N, Bred, Calving), and a primary action chosen by state ("Book a protocol", "View countdown", "Book again").
- **Protocol card:** three rows - Ovsynch (AI in 10 days, $320), Presynch (14 days, $260), Cosynch (7 days, $380) - each with a one-line explanation, a disabled state naming why ("already bred", "one protocol already open"), and a footer "one protocol per herd at a time".
- **AI countdown card:** "AI day 122 (in 4 days) - conception band 40-55% (estimate)". The card explains what can still change the outcome (weather on the AI day, protocol efficacy, herd condition) and marks a year-end protocol as "will resolve after the year ends" when the AI day crosses into the next year.
- **Transfer sheet:** donor picker limited to compatible owned herds with the recipient picker limited to open recipients, both showing species and status; cost $2,500, success band 50% (estimate); the confirm names both herds and the record is shown on both.
- **Alerts strip:** each alert with its reason and one follow-up button; a failed AI offers "Book again" and "Check the herd".
- **Calving handoff card:** gestation countdown from the breeding record, a note when the ET row is a forecast only, and a link to the birth record.
- **Primary flow:** breeding board -> open herd -> protocol row -> preview fee and AI day -> confirm -> the row gains the AI-day chip -> advance Night past the day -> the pill flips to Bred or Open with a reason -> a failed outcome offers a repeat -> a successful one counts down to calving.
- Empty state: "No herd is in a protocol. Choose an open herd to book one - it costs a fee and resolves on a set day."

## Data and server needs

- Project `advancedReproduction.protocols` (id, protocolId, startedDay, aiDay, aiYearIndex, completed, succeeded) and `transfers` into the herd detail or a dedicated typed `DeskViews.breeding` slice (`protocol.ts:928-960`); today the fields exist only in state (`herd-state.ts:352-353`).
- Expose the protocol catalog (label, daysToAi, costCents, efficacy) from `SYNC_PROTOCOLS` (`advanced-reproduction.ts:51-71`) to the client, or return it from `get_advanced_reproduction_status` (`registry/advanced-reproduction.ts:91-118`).
- Return the conception chance band from `syncProtocolConception` (`advanced-reproduction.ts:269-283`) in the booking preview, labelled as an estimate.
- Fix the tool copy at `registry/advanced-reproduction.ts:26` to state the AI resolves on its scheduled day at Night.
- Map `PRECONDITION_FAILED`, `BREEDING_NOT_READY`, `RECORD_CAP_EXCEEDED` and `WRONG_SPECIES` to plain recovery text in `language.ts`.
- Publish the ET forecast clamp honestly: either let the scheduled row carry `dueYearIndex` past the year end or add a `compressedForecast: true` flag the card can state.
- Add a per-herd transfer record view on both donor and recipient rows; the engine already stores both ids (`advanced-reproduction.ts:425-450`).

## Accessibility

- Keyboard: Animals desk -> Breeding tab -> herd row -> protocol option -> review -> confirm; focus trapped in the dialog (`action-dialog.tsx:64`) and restored on close.
- Status is never colour-only: open, pending, bred, failed and calving each carry an icon and a word.
- Dates and days together ("Day 122, in 4 days") with tabular figures.
- The chance band is text ("40-55% (estimate)"), never a colour or a bar alone.
- Reduced motion removes the countdown animation; the day number is always text. Sound is opt-in.
- Copy: 8th-grade; "synchronisation protocol", "timed AI" and "embryo transfer" explained on first use and linked to the glossary.

## Player mental model and learnability

- **Prerequisites:** a herd must be open and healthy to conceive; a protocol schedules the AI; conception is not certain.
- **Likely misconception:** "booked means bred tomorrow." The AI resolves on a set day, possibly more than a week later, and can fail. The countdown card must lead with the exact day, and the first failed AI must be explained, not punished silently.
- **First success:** booking a protocol and seeing the AI countdown begin with its day and band.
- **Teaching order:** open status -> a protocol -> the countdown -> a failed outcome and a repeat -> embryo transfer -> calving handoff.
- **Safe practice:** practice herd; the protocol is a one-time fee and not reversible, so it is confirmed; the board previews fee and date before booking.

## Usability risks

- **A protocol is booked on a herd that is not breedable** - prevention: the herd row shows age and condition gates before the card opens; recovery: the refusal names the missing gate.
- **The player expects AI tomorrow** - prevention: the countdown card leads with the exact day; the tool description is corrected; recovery: an alert explains a delayed or overdue resolution.
- **A transfer is recorded on only one herd** - prevention: the confirm names both donor and recipient; recovery: both herd histories show the transfer.
- **Trust risk: the fee is charged but nothing resolves** - prevention: the board tracks the AI day and flags it overdue; recovery: the alert links to the herd and the follow-up.

## Emotional experience and pacing

- **Before:** focused planning - a calendar and a herd to move.
- **During:** a held breath as the AI day approaches, then a careful transfer decision.
- **After:** a quiet win at conception; a sting at failure with a clear next step.
- **Peak and ending:** the first confirmed conception is the peak; the calving handoff closes the arc. Remove the sense of gambling: every outcome shows what went in and what could change next time.

## Juice and feedback moments

- **Protocol booked** (level 2): the herd row gains an AI-day chip that settles into the timeline; reduced motion: chip appears; sound: a soft stamp, opt-in.
- **AI resolves conceived** (level 3, milestone): the status pill flips to Bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **AI resolves failed** (level 1): the pill turns to Open with a plain reason and a "Book again" action; reduced motion: static; sound: none.
- **Embryo transfer recorded** (level 2): both herd cards show the transfer line together; reduced motion: static; sound: none.

## Open questions

- Should the AI day be a calendar date, a day number, or both, for a student learning the phase clock?
- Is embryo transfer better unlocked early as a toy or late as a reward?
- How much of the conception chance should be explained as a band versus a single number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one incomplete protocol can exist per herd, and the card says so before booking.
- [ ] The AI date is shown exactly, and resolution is never implied to happen the next Night.
- [ ] A failed AI offers a repeat and a check, and the failure is explained.
- [ ] Embryo transfer restricts donors and recipients to valid owned herds and records on both.
- [ ] An assisted conception reaches calving through the same birth record exactly once.
- [ ] A year-end protocol that cannot resolve inside the year is labelled as such.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Protocol definitions and intervals, AI-date rollover, conception probability, weather and efficacy inputs, embryo-transfer success, gestation and birth processing, and fee settlement are engine-owned (`advanced-reproduction.ts:51-80`, `:157-330`, `:361-470`); the UI displays their results.
- The ET forecast clamp at `advanced-reproduction.ts:455-465` and any provider-schema omissions are engine issues; the UI must not paper over them by guessing argument names or hiding a compressed protocol. The argument keys are now listed in `input-schema-fallbacks.ts:250-267`.
- The 305-day lactation and calving path are engine rules (`livestock-breeding.ts`); the UI reads their outcomes.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - **No breeding board.** The Breeding tab is a two-column timeline plus lifecycle list (`animals-desk.tsx:722-729`); it has no protocol row, no pending-AI chip, no transfer row and no primary action. The `breed` catalog entry (`action-catalog.ts:273-281`) covers natural service only.
  - **Protocols and transfers are not in the action catalog.** There is no `sync` or `transfer` entry among the animal verbs (`action-catalog.ts:208-410`), so the Guided care wizard (`animal-care-wizard.tsx:25-36`) can never offer them. Only the raw tool picker can.
  - **The AI day is never shown.** The protocol record persists `startedDay`, `aiDay` and `aiYearIndex` (`advanced-reproduction.ts:188-202`) but no view projects them; the player cannot tell whether the AI resolves in 3 days or 12.
  - **The tool description contradicts the engine.** `schedule_sync_protocol` says "Timed AI resolves on the next Night" (`registry/advanced-reproduction.ts:26`) while the Night resolves only at or past the AI day (`advanced-reproduction.ts:262-275`). This is exactly the "booked means bred tomorrow" misconception the prompt warns about, taught by the product itself.
  - **The one-protocol rule is invisible until refusal.** `PRECONDITION_FAILED` (`advanced-reproduction.ts:182-184`) has no plain-language mapping in `language.ts:4-30`.
  - **The transfer clamp is silent.** The embryo-transfer parturition forecast clamps the due day with `Math.min(365, ...)` (`advanced-reproduction.ts:455-465`) while the AI day rolls into the next year correctly (`:197-202`). A late-year transfer can therefore show a compressed due date without the "resolves after the year ends" label the prompt demands.
  - **Donor and recipient are not compared in the UI.** The engine restricts to compatible owned herds, open recipients and distinct donor/recipient (`advanced-reproduction.ts:371-400`), but the form offers plain id inputs and the failure codes are unlabelled.
  - **No repeat-and-check follow-up.** A failed AI leaves the herd open with a journal line; nothing offers "Book again" or "Check the herd".
  - **No season comparison.** `SeasonRecap` is generic (`season-recap.tsx:50`) and there is no protocol-versus-conception tally.
  - **Chance is never labelled.** `syncProtocolConception` combines weather and the protocol efficacy (`advanced-reproduction.ts:269-283`; `livestock-genetics.ts:886-924`), but no chance band is shown before paying.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
