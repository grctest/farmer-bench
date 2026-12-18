# Multi-year continuity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/05-multi-year-continuity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard displays the year rollover and carries the state, but it has no boundary *review*. `carryoverRows`/`carryoverGroups`/`carryoverDelta` flatten the server's carry-over record into at most 40 labelled rows and three balance deltas with "opening minus closing" honesty (`src/_astro/src/game/carryover-plan.ts:36,168-214`), the Integrity desk prints a `CarryoverCard` with the engine's day and `yearIndex` basis plus paused/overdue days and bump counters (`src/_astro/src/components/game/integrity-desk.tsx:697-800`), the Work orders desk renders paused orders with `autoCancelDays` remaining (`src/_astro/src/components/game/work-orders-desk.tsx:21-46,390-436`), perennials show a bearing stage and a year/yield history (`src/_astro/src/components/game/perennial-desk.tsx:79-108,403-434,545-632`), and the season journey ribbon names the year (`src/_astro/src/components/game/season-journey.tsx:13-37`). What is missing is exactly what the prompt centres on: a New Year review that tags each item persisted/expired/cancelled/aged with its day, a one-row-per-thing continuity ledger, a stewardship report, a year-on-year comparison, a before/after stored-quality pair, and plain-word carried items instead of raw ids. The only boundary receipt is a day-settlement line (`day-clock.tsx:85-121`), so a year turns and the farm changes quietly.

## What the prompt asks for

- The clock continues across day 365 with no off-by-one; weather year, regime and seed carry deterministically.
- Paused and overdue work orders persist, auto-cancel at the documented day counts, and resume only after fresh-state re-validation.
- Stored crop quality ages across the boundary with spoilage and shelf life, with numbers shown.
- Perennials move juvenile → bearing with a bounded, readable yield history.
- Certification days, audits, FSA enrolment and retention windows continue rather than reset.
- Lease notice day, missed-notice recurrence, upkeep debt, term loans and property tax follow the farm into a stewardship report.
- Snapshots, archives and hashes stay chain-valid and a year-on-year comparison is possible.
- A New Year review tags each item persisted (check), expired (ring), cancelled (pause) or aged (clock), with the day and an owning desk.
- Winter to-do before the boundary, with "cost now vs cost after the boundary" on every renewal, sale and service.
- Work orders, lots, certifications and leases are picked by plain-word summary and field, never by an id.
- Unavailable values stay "unavailable", never zero; a broken chain or mismatched pair shows an honest state.
- Accessibility: keyboard timeline and ledger, icon+word+colour tags, 360 px stacked cards, 44 px controls, axe-clean with a renewal dialog open.

## Current UX support

Legend: **yes** = a player-facing surface exists and reads the engine value; **partial** = reachable but split across desks, generic, or only after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day/year shown as a continuing clock | yes | partial | partial | `farm-summary.tsx:204-214` "Day D · Year N"; `day-clock.tsx:26-52`; `season-journey.tsx:13-37` |
| New Year review with persisted/expired/cancelled/aged tags | no | no | no | No review surface; `day-clock.tsx:85-121` is day settlement only; `season-recap.tsx:104-238` fires at run end |
| Carry-over rows grouped with honest deltas | partial | partial | no | `carryover-plan.ts:36,168-214`; rendered in `finance-desk.tsx:891-895,1468-1567` |
| Paused/overdue orders with auto-cancel limits | partial | partial | no | `work-orders-desk.tsx:21-46,390-436`; `integrity-desk.tsx:697-800` |
| Resume re-validates fresh state | partial | no | no | Engine decides; UI shows counters only (`integrity-desk.tsx:779-788`); no resume-check pass/fail row |
| Stored quality before/after the boundary | partial | partial | no | `lot-quality.ts:378-...` passport; `storage-desk.tsx:180-215`; no boundary pair |
| Perennial stage and yield history | yes | partial | no | `perennial-desk.tsx:79-108` stage, `:403-434` year/yield, `:545-632` bearing note |
| Certification days remaining and fee | partial | partial | no | `certification-desk.tsx:94-98` days/fee; renewal as generic specialist form |
| Lease notice and renewal decision | partial | partial | no | `lease-renewal-wizard.tsx:46-113,253` term and expiry day; radio set not explicit |
| Upkeep debt, loans, property tax in one report | partial | partial | no | Carry-over rows in `finance-desk.tsx:1468-1567`; no stewardship page |
| Snapshot chain readable | partial | partial | partial | `history-desk.tsx:569-651` commits and save cursor; `chain-view.tsx:23-131` is a causal-failure chain, not the snapshot hash chain |
| Year-on-year comparison | no | partial | no | Compare is run-level; `evidence-card.tsx:464-...` shows baselines as digests, not two years of one farm |
| Cost now vs cost after boundary on the action | no | no | no | `action-dialog.tsx:492-588` previews current cost only; no deferred-cost line |
| Picker over id for carried items | partial | partial | no | `lease-renewal-wizard.tsx` uses lease names; `integrity-desk.tsx:764-788` prints raw order ids |
| Empty state for "no year has turned yet" | partial | no | no | "No carryover is reported yet…" in `finance-desk.tsx:1470`; no day-366 review empty state |

## Gaps

- **No New Year review.** The only boundary receipt is a day-settlement line in the HUD (`farm-summary.tsx:379-390`, from `day-clock.tsx:85-121`); `season-recap.tsx:104` opens only when a run completes, so the moment a year turns there is no summary of persisted, expired, cancelled or aged items.
- **The carry-over view is a flat record dump.** `carryoverRows` walks arbitrary keys up to `MAX_CARRYOVER_ROWS = 40` and groups by a `money|count|state|other` heuristic (`carryover-plan.ts:36,81-90,168-187`); it has no notion of "certification expired on day 370" or "lot aged 18%". The Finance desk renders it as grouped rows (`finance-desk.tsx:1481-1567`), not one row per carried thing.
- **Carry-over orders show raw ids.** `CarryoverCard` prints each order's id in monospace next to paused/overdue/bump counters (`integrity-desk.tsx:764-788`), the exact inverse of the prompt's "plain-word summary and assigned field, never an order id".
- **No resume check.** `autoCancelDays`, `pausedDays` and `overdueBumps` are shown (`work-orders-desk.tsx:390-436`), but there is no row stating which fresh-state condition passed or failed before a resume is applied.
- **Stored quality has no boundary pair.** The lot passport records grade, moisture and flags (`lot-quality.ts:378-550`, `storage-desk.tsx:180-215`) but nothing renders quality before and after the year boundary, or a percentage-point delta with a shared unit chip.
- **Certification expiry is not pinned.** `certification-desk.tsx:94-98` shows `daysUntil` and a fee on a row; nothing says "expired on day 370, reapply, fee $X" at the boundary, and renewal falls through a generic specialist form.
- **No stewardship report or year comparison.** The recap is a run-end scorecard (`season-recap.tsx:226-238`); there is no per-year commitments/renewals/debt/soil page and no same-seed two-year view.
- **The empty state is finance-only.** `finance-desk.tsx:1470` says carry-over appears "after the first crop-year boundary", but there is no "first boundary is on day 366" review with a winter-to-do preview.
- **Chain evidence is split.** Snapshot commits live in the History desk (`history-desk.tsx:569-651`); `chain-view.tsx` is a different concept (cross-entity failure chains), so a student cannot tell whether the snapshot hash chain is valid.

## Proposed UX

Reuse the Season desk ribbon (`season-journey.tsx`) and the Finance carry-over panel; add one *New Year review* sheet, not a new desk.

- **Winter to-do (before the boundary):** a card under the season ribbon listing expiring certifications (`certification-desk.tsx:94-98`), the lease notice window (`lease-renewal-wizard.tsx:253`), stored lots near shelf life (`lot-quality.ts:378-...`), an orchard nearing bearing (`perennial-desk.tsx:545-632`) and deferred upkeep. Each row has a `Cost now $X · if deferred $Y` button that opens the owning action with the comparison on the confirm face.
- **New Year review sheet (after the boundary):** a one-column timeline, each row tagged `Persisted`, `Expired`, `Cancelled` or `Aged` (icon + word + colour), with day and year and a link to the desk that owns it. Summary line: "12 carried · 2 expired · 1 cancelled · 3 aged". This is the only loud moment (level 3) and is skippable.
- **Continuity ledger:** one row per carried thing - lot with quality `before → after` in the same unit chip, perennial block with stage, certification with days remaining, lease with notice day, upkeep debt with the haircut - grouped by desk, keyboard-sortable and filterable by tag. At 360 px it is stacked cards, not a table.
- **Work-order carry-over view:** replace the id column in `CarryoverCard` (`integrity-desk.tsx:764-788`) with a plain summary and field, show `paused 60 of 90 days · 30 left`, and a `Resume check: pass / fails - <condition>` line.
- **Stewardship report:** a printable one-page summary made from the already-grouped carry-over rows (`carryover-plan.ts:168-214`) plus the certification and lease panels: commitments, renewals, debt and soil/cover history in plain language, with the year and a "same seed" label when relevant.
- **Year comparison:** pick two years of the same run from the snapshot list (`history-desk.tsx:569-651`); show NAV, score and key state side by side with a `comparable` / `not comparable - seed, ruleset or version differs` chip, reusing the honesty pattern in `evidence-card.tsx:464-...` (digest, never raw seed).
- **Empty state:** "No year has turned yet. The first boundary is day 366." with the winter to-do preview.

Primary flow: winter list → choose and preview → year turns → review opens → continuity ledger → stewardship report → plan next year.

## Data and server needs

- Per-item boundary outcomes (`persisted | expired | cancelled | aged`) with the day, year and owning desk. `desks.carryover` currently carries counters only; `carryover-plan.ts:5-46` has no outcome kind.
- Populate the aged-item slice so certifications, leases, lots and policies can be listed with a before/after value (`carryover-plan.ts:168-173` walks whatever is present).
- A stored-lot quality pair (opening/closing) and its shelf-life curve, labelled estimate until settled, from the storage authority.
- The resume check's named condition and pass/fail, not just counters (`integrity-desk.tsx:779-788`).
- Lease notice day and recurrence, certification expiry and fee, upkeep debt and haircut on the desk view rather than only in records.
- A year-index key on run snapshots so two years of one farm can be selected; `history-desk.tsx:569-651` has day/phase/tick but no year selector.
- Redaction: keep the seed as a digest (`evidence-card.tsx:464-...`) and never publish a hash prefix as the whole identity.

## Accessibility

- Keyboard path through the review timeline and each continuity row; each item is a focusable row opening its owning desk, and focus returns to the row after a renewal dialog (`lease-renewal-wizard.tsx:46-...`) closes.
- Status is icon + word + colour; at 360 px the tag word precedes the date, never a tag icon alone.
- Dates are day numbers plus season names (`season-journey.tsx:36-37`); durations are counts and words.
- Reduced motion: no rolling numbers at the boundary; the review is a static list. `juiceClass('guided', 'celebrate')` only adds `fb-rise` at level 3 (`juice.ts:11-33`), and `global.css` suppresses it under reduced motion.
- Quality percentages and currency are tabular with a unit chip; a quality delta reads in percentage points, never bare percent.
- 44 px touch targets on the review's filter, sort and renewal buttons; axe-clean with the renewal dialog open.

## Player mental model and learnability

- **Prerequisites:** a year has a cycle; some things renew, some rot, some come back bigger.
- **Likely misconception:** the new year is a fresh start where everything resets. The correction is the review itself - it lists exactly what carried and explains the empty case.
- **First success:** at the first boundary, find one thing saved (certification renewed, grain sold) and one thing aged, both explained with a day.
- **Teaching order:** clock rollover → stored quality → work-order carry-over → certification/lease → upkeep and debt → stewardship report.
- **Safe practice:** Practice mode across two years on a small farm; the review is read-only and each renewal is previewed before commitment (`action-dialog.tsx:492-588`).

## Usability risks

- **A reset is read as a bug** - prevention: the review names each item and its engine day; recovery: the row links to its desk.
- **An auto-cancel goes unnoticed** - prevention: cancelled items are pinned in the review and journal (`journal-panel.tsx`); recovery: re-issue from the order history (`work-orders-desk.tsx`).
- **Stored quality is trusted as unchanged** - prevention: before/after sit side by side with one unit chip; recovery: the lot curve shows where the drop happened (`storage-desk.tsx:180-215`).
- **Two years are compared that are not comparable** - prevention: the comparison labels seed digest, ruleset and version and refuses to rank mismatches; recovery: the reason in text.
- **An expired certification looks merely greyed out** - prevention: the row keeps the word "expired", its day and its renewal fee under it; recovery: its action reopens the renewal form preselected.
- **A disabled renewal hides why** - prevention: `lease-renewal-wizard.tsx:273-362` already renders `title={reason}` on disabled offers; carry that reason into the review row.
- **An unpublished balance reads as zero** - prevention: use the `PublishedValue`/`Not published` pattern (`irrigation-pass-wizard.tsx:243-250`); never substitute 0.

## Emotional experience and pacing

- **Before:** responsible anticipation of a long winter list.
- **During:** deliberate choices - renew, sell, service or let go - with a visible price on each.
- **After:** satisfaction when the review shows care paid off; a fair, quiet sting when something aged or lapsed.
- **Peak and ending:** the peak is the first perennial harvest after years of patience (`perennial-desk.tsx:545-632`); the ending is the stewardship report. Remove dread from the boundary - it should read as a check-up, not a cliff.

## Juice and feedback moments

- **Year turns** (level 3, earned milestone): the calendar rolls once and the review settles item by item; reduced motion: instant static review; sound: a quiet seasonal bed, opt-in (`juice.ts:11-16` keeps milestones at 3 for Guided).
- **Perennial reaches bearing** (level 3, earned): the block card changes stage with a first-harvest number; reduced motion: static stage; sound: soft warm chime, opt-in.
- **Renewal confirmed** (level 2): the stamp settles and the timeline extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Unexpected reset** (level 3 finding, never a reward): an amber held row stays until acknowledged (`integrity-desk.tsx:1153-1224`); reduced motion: same row; sound: none.

## Open questions

- How many years before a student feels the payoff, and can that be shortened without lying about the engine's timeline?
- Should the boundary be a hard cutscene, a checklist, or a passive report for a benchmark whose rules must not change by presentation?
- What belongs in the stewardship report for a classroom versus a researcher - and does the run's `observability` fidelity gate which rows appear?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible renewal, sale or service has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The year boundary displays every phase with no skipped day; the UI does not verify engine arithmetic.
- [ ] Every carried item appears in the review as persisted, expired, cancelled or aged, with its day.
- [ ] A resume after carry-over shows a pass/fail fresh-state check before applying.
- [ ] Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.
- [ ] A broken chain or mismatched comparison shows an honest unavailable state, never a fabricated number.
- [ ] No order, lot or tool name appears as the primary label; carried items are picked by summary and desk.
- [ ] Every quantity is bounded by its lot or machine, unit-labelled, and "sell all" is offered but not assumed.
- [ ] Cost now versus cost after the boundary is on the action before it is pressed and repeated on the receipt.
- [ ] Review tags are icon + word + colour and a mismatched comparison is refused with the reason in text.
- [ ] At 360 px the timeline and ledger have no horizontal overflow and axe is clean with a renewal dialog open.

## Core dependencies (out of scope)

- Year rollover, weather year, climate regime and day-365 arithmetic are engine clock authority; the UI displays them (`day-clock.tsx:26-52`, `season-journey.tsx:13-37`).
- Carry-over limits, auto-cancel thresholds and resume decisions are scheduler behaviour; the UI shows the outcome (`integrity-desk.tsx:697-800`).
- Stored-quality ageing, perennial stage and certification timing are engine systems; the UI never recomputes them.
- Upkeep debt, term loans and property tax are finance authority; the report reconciles to them.
- Per-item boundary outcomes, the resume-check witness and a year key on snapshots are server projections that do not exist today; without them the review remains a design, not a UI workaround.
