# Herd-work-day farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/54-herd-work-day-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page already shows average weight, a condition gauge and withdrawal clocks, and the engine has muster sessions, FEC-directed drench with resistance, hoof trimming, a vaccine fridge and condition history, but there is no Muster Yard screen, no session queue, no FEC or resistance readout, no fridge card, and the whole loop is reachable only as one generic `manage_herd_work` form.

## What the prompt asks for

- Read the state: booked sessions, weights, condition trends, drench history, resistance, fridge temperature and efficacy, and the next session or enabling tool.
- Book deliberately: schedule a hoof-trim, weigh or drench day for a herd, see the price and due day, and know whether it creates a real work order or only a muster record.
- Weigh for truth: run a weigh session that updates the average from the engine's reading - never from a number the player types - and see how it feeds cull and processor value.
- Drench on evidence: use the FEC to decide, respect product gates, track efficacy and resistance, and live with the withdrawal.
- Protect the cold chain: watch the fridge through power loss, see efficacy fall, and restore power.
- Follow through: check condition, welfare and reserves after the session, and decide what changed.
- Close the year: weigh and drench cycles reconciled against cost, mortality, blocked sales and NAV.
- A Cattle card and Muster Yard with Sessions, Weigh, Drench, Fridge, Condition and History tabs; a session queue; suggestion cards; journal and inbox results.
- Warnings for falling weight, high resistance, a warm fridge, active withdrawal and an overdue session.
- Full keyboard path, non-colour status, units, chart text summaries, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cattle card and Muster Yard with Sessions/Weigh/Drench/Fridge/Condition/History | no | no | no | `farm-board.tsx:238-290` renders a herd tile with species glyph and health band; `animals-desk.tsx:517-548` has six generic herd tabs and no muster screen |
| Muster header: herd, head, average weight, condition trend, resistance, fridge, efficacy, withdrawal | partial | partial | no | Avg weight `animals-desk.tsx:582-592` from `herd-plan.ts:332-341`; condition gauge `herd-plan.ts:486-522`; withdrawal clocks `281-329`; nothing shows resistance, fridge or efficacy |
| Session queue with kind, day, price, status and id | no | partial | no | `scheduleHerdWorkDay` (`herd-work.ts:272-346`) creates sessions; they land as generic `session` records (`records.ts:178-232`) and never reach the herd page |
| Book a session with price and due day | partial | yes | partial | `manage_herd_work action=schedule` (`tools/registry/herd-work.ts:130-152`); opens as a specialist schema form (`action-catalog.ts:1249-1264`); no herd-targeted card |
| Weigh session reads the seeded weight, updates the average, shows sample size | partial | yes | partial | `runWeighSession` (`herd-work.ts:349`); the average is shown on the herd page but the session, sample size and previous average are not |
| Drench decision with FEC, product gate, efficacy, resistance and withdrawal | partial | partial | no | `runDrenchDecision` (`herd-work.ts:473-590`); FEC is derived in the tool and caller FEC args are returned as ignored (`tools/registry/herd-work.ts:179-221`); withdrawal clocks are visible (`herd-plan.ts:281-329`); no FEC or resistance display |
| Hoof trim with operator skill and complication risk | partial | partial | no | `runHoofTrimSession`; `husbandry_task foot_trim` (`care.ts:101-113`); operator gate `tools/registry/herd-work.ts:110-126` |
| Fridge temperature, excursion minutes, efficacy decay, power service | no | no | no | Fridge state `herd-work.ts:77-118,590-630`; excursion alert `663-671`; no card or service action in the UI |
| Condition tracking start/stop with trend and text summary | partial | partial | no | `track_condition` (`animal-care.ts:904-955`) keeps a 14-entry buffer; the gauge reads only `nutrition.conditionScore` (`herd-plan.ts:486-522`); no start/stop control |
| History as a filterable table | partial | partial | no | Generic records list `animals-desk.tsx:1049-1094`; office All records `office-dialog.tsx:187-188`; no session or drench history |
| Warnings: weight falling, resistance high, fridge warm, withdrawal active, session overdue | partial | partial | no | `herdWorkAlerts` (`herd-work.ts:631-674`) joins `context.alerts` (`observe-views.ts:4422`); the fridge alert names no herd so it is absent from the herd page (`herd-plan.ts:573-600` filters by herd id); withdrawal banner `animals-desk.tsx:299-313` |
| Plan queue staging "muster, weigh, drench, trim, release" | no | no | no | `plan-tray.tsx` stages single catalog actions only (`plan.ts:1-100`) |
| Season recap reconciled against cost, mortality, blocked sales and NAV | partial | no | no | `season-recap.ts:139-163` shows cash, debt, NAV and inventory only |
| Keyboard, non-colour, units, chart summaries, reduced motion, 8th-grade copy | partial | partial | partial | Herd tablist `animals-desk.tsx:608-626`; focus trap `action-dialog.tsx:64`; `MetricGauge` `game-ui.tsx:45-85`; reduced motion `global.css:216-232`; glossary has `withdrawal`, `fatigue` and `cull` but not FEC, resistance, efficacy or BCS |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- No muster surface: `manage_herd_work` is a specialist free-form tool (`action-catalog.ts:1249-1264`) with no catalog definition, herd target or kind enum, so Guided Farm can only open one long schema form.
- Sessions are invisible as sessions: `HerdWorkSession` records are stored under `extendedSystems.herdWork.sessions` (`herd-work.ts:49-58`) and become generic `session` records (`records.ts:178-232`) that the Animals desk's kind filter never picks up (`animals-desk.tsx:45-49`).
- FEC, resistance, fridge temperature and vaccine efficacy are engine state (`herd-work.ts:38-118`) plus a `status` action (`tools/registry/herd-work.ts:223-238`), with no player surface.
- The weigh average is engine-seeded, which is right, but the UI cannot show the sample size, the previous average or that the number was not typed.
- A drench can be blind: the tool derives FEC from state and rejects when none exists (`tools/registry/herd-work.ts:191-201`), yet the form shows neither the FEC value nor the "no FEC - drench would be blind" state.
- Resistance rises silently: `runDrenchDecision` accumulates it (`herd-work.ts:505-537`) and no screen shows before/after.
- The condition history buffer is kept by the engine (`track_condition`) but the gauge only shows the current score.
- The fridge excursion alert is not attached to a herd and so misses the herd page; it survives only in the journal alerts tab.
- No drench, hoof-trim or weigh history grouped by herd; sessions are only findable by scrolling all records.

## Proposed UX

- **Muster Yard:** a sub-desk inside the Animals office, opened from the herd page header (`Muster Yard`) and from a session-due alert. Tabs: Sessions, Weigh, Drench, Fridge, Condition, History.
- **Muster header:** herd, head, average weight with the last change, condition trend word, resistance meter with its band, fridge temperature with a `measured`/`not measured` badge, efficacy, withdrawal chip, and one enabling verb.
- **Sessions:** a queue table - kind, day, price, status (`booked`, `active`, `done`), session id - where each row opens a session card with the animals affected, the expected work and the charge. Booking shows price and due day before posting; a charge without a queue entry is shown as two rows: `Charged` and `No session booked`, with retry.
- **Weigh:** a scale readout with the engine average, the sample size, the previous average and the change, labelled `settled for this session`; the card explains that the number is read from the engine and feeds cull and processor value.
- **Drench:** the FEC reading with its date and validity, the product, the dose basis, efficacy, resistance before and after, withdrawal days and a decision stamp (`Drench` or `Skip - FEC below threshold`). Skip is a first-class button; a missing FEC shows `FEC unavailable - drench would be blind` and offers a sample first.
- **Fridge:** a temperature line with the excursion band, excursion minutes this year, efficacy decay, power source and a `Service power` action; a missing sensor reads `not measured`, never a perfect cold chain.
- **Condition:** a BCS series with start/stop, a trend line, a text summary and a table toggle.
- **History:** filterable by session, weight, drench and fridge events.
- **Primary flow:** a due-session alert -> Muster Yard -> the session row explains the price and the animals -> weigh runs and the average ticks to the engine value -> the drench tab reads FEC and resistance -> `Skip` or `Drench` with the withdrawal previewed -> the fridge card shows the warm excursion and the service action -> the journal line summarizes the day.

## Data and server needs

- Add a typed `desks.herdWork` view (`protocol.ts:931-962`) with sessions, resistance per herd, fridge temperature and excursions, vaccine efficacy and the last drench product from `herdWorkFor` (`herd-work.ts:104-118`).
- Project the FEC evidence (epg, test day, days since) and the derived decision input (`tools/registry/herd-work.ts:25-76`) into the drench card.
- Expose `conditionScoreHistory` and its trend (`animal-care.ts:940-952`) beside the current score.
- Define `manage_herd_work` in `action-catalog.ts` with `targetEntity: 'herd'`, a `kind` enum and `action` enum so the guided form is short.
- Attach herd ids to herd-work alerts (`herd-work.ts:655-671`) so the fridge alert reaches the herd page.
- Give `session` records a herd page grouping or link them through `herdId` (`records.ts:128-147` already collects id links).

## Accessibility

- Keyboard path: map -> herd tile -> Muster Yard -> tab -> session -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:64`).
- No colour-only status: resistance, fridge, withdrawal and session state each carry an icon and a word.
- Units everywhere: head, kg, epg, °C, hours, doses.
- The weight and condition series have text summaries and table toggles.
- Reduced motion removes the scale count-up; the settled weight appears at once (`global.css:216-232`).
- 8th-grade copy; FEC, EPG, resistance, withdrawal, efficacy and BCS explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** animals have real weights; a drench kills worms but worms can resist; a vaccine can spoil; a session costs money and labour.
- **Likely misconception:** every animal needs drenching, and the scale is just a number. The drench card must show the FEC decision and the resistance cost, and the weigh card must show how the average feeds cull and processor value.
- **First success:** weighing a mob and seeing the average update from the engine.
- **Teaching order:** book -> weigh -> read condition -> FEC -> drench -> hoof trim -> fridge -> resistance.
- **Safe practice:** practice mode with a small mob; a session is previewed; a drench can be skipped without penalty when the FEC is low.

## Usability risks

- **The player drenches every time** - prevention: the decision card shows FEC, the threshold and the resistance cost, with `Skip` as a first-class choice; recovery: resistance history explains a later failure.
- **The weight is assumed to be typed in** - prevention: the scale readout is engine-provided and read-only, labelled with the sample size; recovery: the session history compares readings.
- **A booked session that charges but does not queue is invisible** - prevention: the session card shows both the charge and the queue state; recovery: retry or cancel with the charge id.
- **The fridge looks fine without a real reading** - prevention: the fridge card labels its source and says `not measured` when there is no sensor; recovery: install or service.
- **Trust risk - resistance rises silently** - prevention: every drench shows resistance before and after; recovery: the resistance chart and product suggestions.

## Emotional experience and pacing

- **Before:** the anticipation of a muster - animals to handle, a crew to coordinate.
- **During:** focused, physical work with small revelations - a heavy animal, a lame one, a high egg count.
- **After:** satisfaction when the numbers are honest; a lesson when resistance or a warm fridge bites.
- **Peak and ending:** the first weigh day that changes a sale decision is the peak; the year-end muster recap is the ending. Remove the feeling of blind routine: every session must tell you something.

## Juice and feedback moments

- **Weigh session complete** (level 2): the scale settles and the average ticks to the engine value; reduced motion: final number; sound: a soft scale tick, opt-in.
- **Drench decided** (level 2): the FEC band and the decision stamp appear together; reduced motion: static stamp; sound: none.
- **Fridge saved** (level 3): the temperature line returns to range and the efficacy chip stops falling; reduced motion: static line; sound: one warm generator note, opt-in.
- **Muster day done** (level 3): the session card closes with head, average weight and treatments; reduced motion: static card; sound: a gate latch, opt-in.

## Open questions

- Should the player ever choose drench against a low FEC, and how does the game make the resistance cost legible before it is too late?
- Is the weigh session a single click or a per-animal mini-interaction?
- How much of the fridge should be player-controlled - power only, or temperature settings too?
- Should resistance ever force a herd-wide failure, or stay a slow tax?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A session shows its kind, price, day and queue status before and after booking.
- [ ] Weighing updates the average from the engine and labels the sample size.
- [ ] A drench shows the FEC evidence, the product gate, the withdrawal and the resistance change.
- [ ] A drench without FEC is labeled as a blind decision.
- [ ] The fridge shows temperature, excursion time, efficacy and the power action.
- [ ] A charge without a queued session is surfaced, not hidden.
- [ ] Withdrawal propagates to every sale outlet.

## Core dependencies (out of scope)

- Seeded weigh readings, drench efficacy, resistance, vaccine efficacy decay and condition drift are engine models; the UI displays their outputs.
- Species cull weights, product approvals and prices are catalog/engine truth.
- Session scheduling, Night passes and the sale gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm a fridge reading for this herd, the card says `not measured` instead of showing a perfect cold chain.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No muster surface: `manage_herd_work` is a specialist free-form tool (`action-catalog.ts:1249-1264`) with no catalog definition, herd target or kind enum, so Guided Farm can only open one long schema form.
  - Sessions are invisible as sessions: `HerdWorkSession` records are stored under `extendedSystems.herdWork.sessions` (`herd-work.ts:49-58`) and become generic `session` records (`records.ts:178-232`) that the Animals desk's kind filter never picks up (`animals-desk.tsx:45-49`). - likely addressed - verify
  - FEC, resistance, fridge temperature and vaccine efficacy are engine state (`herd-work.ts:38-118`) plus a `status` action (`tools/registry/herd-work.ts:223-238`), with no player surface. - likely addressed - verify
  - The weigh average is engine-seeded, which is right, but the UI cannot show the sample size, the previous average or that the number was not typed.
  - A drench can be blind: the tool derives FEC from state and rejects when none exists (`tools/registry/herd-work.ts:191-201`), yet the form shows neither the FEC value nor the "no FEC - drench would be blind" state. - likely addressed - verify
  - Resistance rises silently: `runDrenchDecision` accumulates it (`herd-work.ts:505-537`) and no screen shows before/after. - likely addressed - verify
  - The condition history buffer is kept by the engine (`track_condition`) but the gauge only shows the current score. - likely addressed - verify
  - The fridge excursion alert is not attached to a herd and so misses the herd page; it survives only in the journal alerts tab.
  - No drench, hoof-trim or weigh history grouped by herd; sessions are only findable by scrolling all records.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
