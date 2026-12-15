# Carrying a farm across the year boundary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/05-multi-year-continuity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the clock rolls from day 365 to the next year with no off-by-one, and carry-over work orders, stored-lot quality, perennial stages, certifications and leases are each readable on their own desk, but there is no New Year review, no continuity ledger, no stewardship report and no year-on-year comparison.

## What the prompt asks for

- The clock continues: day numbering, weather year, climate regime and season seed carry forward deterministically, with no off-by-one at day 365.
- Work orders survive or end as documented: paused and overdue orders persist, auto-cancel at stated day counts, and resume only when conditions are re-validated against fresh state.
- Stored crop quality ages across the boundary with spoilage and shelf life, and the numbers are shown.
- Perennials progress from juvenile to bearing, with a bounded readable yield history.
- Certification days remaining, audits, FSA enrolment and payment days, and retention windows continue rather than reset.
- Lease renewal notice day, a missed notice recurrence, upkeep debt, term loans and property tax follow the farm and appear in the stewardship report.
- Snapshots, archives and hashes stay chain-valid, and a year-on-year comparison is possible because the runs are comparable.
- The New Year review tags each item persisted, expired, cancelled or aged, with the day it happened and a link to the desk that owns it.

## Current UX support

Legend: yes = the mode has a player-facing surface with the evidence behind it; partial = some of it exists; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day 365 rolls to year + 1, day 1 | yes | yes | partial | `src/farmbench/engine/clock.ts:99-129`; year shown in `season-journey.tsx:35` |
| New Year review of persisted/expired/cancelled/aged | no | no | no | No review surface; the season recap is end-of-run (`season-recap.ts:66-68`) |
| Carried work orders with limits | partial | partial | no | Integrity carry-over card `integrity-desk.tsx:701-807`; paused rail `work-orders-desk.tsx:384`; projection `observe.ts:3636-3680` |
| Stored quality before/after the boundary | partial | partial | no | Storage passport `storage-desk.tsx:195-215`; ageing reason `lot-quality.ts:224`; no boundary pair |
| Perennial stage and yield history | yes | partial | no | `perennial-plan.ts:306-345`, `perennial-desk.tsx:547-638`, `:402-430` |
| Certification days continue | partial | partial | no | `certification-desk.tsx:92-96`; renewal wizard |
| Lease notice and renewal | partial | partial | no | Contract book sessions `contract-book.tsx:520-562`; `lease-renewal-wizard.tsx:45-420` |
| Upkeep debt, term loans, property tax in one report | partial | partial | no | Money desk year boundary `finance-desk.tsx:1332-1437`; loans `:1656-1736`; obligations `:1544-1612` |
| Snapshot chain intact | partial | partial | partial | History snapshots `history-desk.tsx:443-510`; chain map `chain-view.tsx:130-140` |
| Year-on-year comparison | no | partial | no | Compare runs, not years (`CompareScreen.tsx:120-160`); same-seed warning only |

## Gaps

- There is no New Year review. The only boundary receipt is a day/phase receipt (`day-clock.tsx:80-119`), and the season recap opens only when a session completes (`season-recap.ts:66-68`), so a year boundary passes with no summary of what persisted, expired, cancelled or aged.
- The carry-over projection is orders only. `CarryoverObservation` declares `lifecycleAges` (`observe.ts:3641-3650`) but `carryoverObservation` never fills it (`:3763-3800`); the review can list carried orders but not aged certifications, leases or stored lots.
- The continuity ledger is split across desks. The Money desk's year-boundary panel flattens the carryover record (`finance-desk.tsx:1332-1437`, `carryover-plan.ts:162-207`) and the Integrity desk repeats the order table (`integrity-desk.tsx:701-807`); no single row-per-carried-thing view exists.
- No stewardship report exists. The season recap is a scorecard for the end of the run, not a per-year continuity page with commitments, renewals, debt and soil/cover history.
- No year comparison. The Compare screen takes two runs and warns about seed and ruleset, but there is no way to compare two years of the same run side by side.
- Stored quality is not shown before and after the boundary. The lot passport explains ageing in general (`lot-quality.ts:224`) but the review has no before/after pair or percentage-point delta.
- Expired certifications are not pinned. The certification desk shows days remaining on rows, but nothing in a boundary review says "expired on day 370, reapply, fee $X".
- The carry-over card shows raw order ids in monospace (`integrity-desk.tsx:764-773`) where the prompt requires plain-word summaries.
- The empty state is finance-only: "No carryover is reported yet; it appears after the first crop-year boundary" (`finance-desk.tsx:1334-1337`).

## Proposed UX

Reuse the Season desk (the calendar/journey strip) and add one "New Year review" sheet that opens on the first Morning of a new year; no new desk.

- **Winter to-do list (before the boundary):** a compact list on the Season desk of expiring certifications, the lease notice window, stored grain near shelf life, an orchard nearing bearing and deferred upkeep, each with a "cost now vs cost after the boundary" button.
- **New Year review sheet (after the boundary):** a one-column timeline, each item tagged persisted (check), expired (open ring), cancelled (pause), or aged (clock) - icon + word + colour - with the day it happened and a link to the owning desk. A summary line reads "12 carried · 2 expired · 1 cancelled · 3 aged".
- **Continuity ledger:** one row per carried thing - stored lot with quality before -> after, perennial block with its stage, certification with days remaining, lease with notice day, upkeep debt with the haircut - grouped by desk, with a filter by tag and a sort by days.
- **Work-order carry-over view:** paused and overdue orders by plain-word summary and field, with paused days against the auto-cancel limit, a hold-left bar and a resume check that shows pass or the failing condition.
- **Stewardship report:** a printable one-page summary at the end of the review: commitments, renewals, debt and soil/cover history in plain language, with the year number and the seed state.
- **Year comparison:** pick two years of the same run; show NAV, score and key state side by side with a chip that says comparable or not, and the seed, ruleset and version when not.
- **Empty state:** "No year has turned yet. The first boundary is on day 366." with a preview of the winter to-do list.

## Data and server needs

- Populate `lifecycleAges` in `CarryoverObservation` (`observe.ts:3641-3650`) so certifications, leases, lots and policies can be listed with their age.
- Publish per-item boundary outcomes (persisted, expired, cancelled, aged) with the day and the owning desk, either as a projection or from the year-rollover notices.
- Project stored-lot quality before and after the boundary, ideally with the shelf-life curve the lot passport already reads.
- Expose the auto-cancel limit and remaining days on each carried order (`observe.ts:3779-3787` already has `autoCancelDays`).
- Project the lease notice day and recurrence, certification expiry and fee, and upkeep debt on the desk views rather than only in records.
- The snapshot chain and the year comparison need run-level ids and hashes; `history-desk.tsx:443-510` and `chain-view.tsx` already read them, so the comparison can reuse the same evidence.
- Keep the seed out of the UI unless visible: the comparison labels comparability without revealing the seed.

## Accessibility

- Keyboard path through the review timeline and each continuity row; each item is a focusable row that opens its owning desk, and focus returns to the row after a renewal dialog closes.
- Status is icon + text + colour: persisted, expired, cancelled, aged - the tag word comes before the date, never an icon alone.
- Dates are shown as both day numbers and season names; durations as counts and words.
- Reduced motion: no rolling numbers at the boundary; the review is a static list that settles item by item only at a milestone.
- Quality percentages and currency in tabular figures with units; a quality delta reads in percentage points, not percent.
- The continuity ledger sorts and filters by keyboard; at 360 px it is a stacked card list rather than a wide table.

## Player mental model and learnability

- **Prerequisites:** a year has a cycle; some things renew, some rot, some come back bigger.
- **Likely misconception:** the new year is a fresh start where everything resets. The correction: the review shows exactly what carried, and the empty case is explained rather than assumed.
- **First success:** at the first boundary, find one thing saved (a certification renewed, grain sold) and one thing let age, both explained.
- **Teaching order:** clock rollover -> stored quality -> work-order carry-over -> certification/lease -> upkeep and debt -> stewardship report.
- **Safe practice:** Practice mode across two years on a small farm; the review is read-only and every renewal is previewed.

## Usability risks

- **A reset is assumed to be a bug** - prevention: the review labels each item and cites the documented behaviour; recovery: the item links to its desk.
- **An auto-cancel goes unnoticed** - prevention: cancelled items are pinned in the review and the inbox; recovery: re-issue from the order history.
- **Stored quality is trusted as unchanged** - prevention: before and after sit side by side; recovery: the curve explains the drop.
- **Two years are compared that are not comparable** - prevention: the comparison labels seed, ruleset and version and refuses to rank mismatches; recovery: the reason is shown.
- **An expired certification looks merely greyed out** - prevention: the row keeps the word "expired", its day and the renewal fee; recovery: the action reopens the renewal form preselected.
- **A before/after quality pair is compared across units** - prevention: both figures carry the same unit chip and the delta reads in percentage points; recovery: the lot curve shows where the drop happened.

## Emotional experience and pacing

- **Before:** responsible anticipation of a long winter list.
- **During:** deliberate choices - what to renew, what to let go, what to service.
- **After:** satisfaction when the review shows care paid off; a fair sting when something aged or lapsed.
- **Peak and ending:** the peak is the first perennial harvest after years of patience; the ending is the stewardship report. Remove dread from the boundary - it should read as a check-up, not a cliff.

## Juice and feedback moments

- **Year turns** (level 3, milestone): the calendar rolls once, the review settles item by item, and the farm name persists; reduced motion: instant static review; sound: a quiet seasonal bed, opt-in.
- **Perennial reaches bearing** (level 3, milestone): the block card changes stage with a single bloom motif and the first harvest number; reduced motion: static stage; sound: a soft warm chime, opt-in.
- **Renewal confirmed** (level 2): the certification or lease stamp settles and the timeline extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Unexpected reset - a finding** (level 3, milestone): an amber held row until acknowledged, never a reward; reduced motion: static row; sound: none.

## Open questions

- How many years before a student feels the payoff, and can that be shortened without lying?
- Should the boundary be a hard cutscene, a checklist, or a passive report?
- What belongs in the stewardship report for a classroom versus a researcher?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The year boundary commits every phase with no skipped day and no off-by-one at day 365.
- [ ] Every carried item appears in the review as persisted, expired, cancelled or aged, with its day.
- [ ] A resume after carry-over re-checks the fresh state before it applies.
- [ ] Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.
- [ ] A broken snapshot chain or mismatched comparison shows an honest unavailable state, not a fabricated number.
- [ ] No order id, lot id or tool name appears on the review, ledger or report; carried items are picked by summary and desk.
- [ ] Every quantity is bounded by its lot or machine, unit-labelled, and defaulted where safe ("sell all" is offered, not assumed).
- [ ] The cost now versus the cost after the boundary is on the action before it is pressed, and the receipt repeats it.
- [ ] The review's tags are icon + word + colour, and the year comparison refuses a mismatched pair with the reason in text.
- [ ] At 360 px the timeline and ledger have no horizontal overflow and axe is clean with a renewal dialog open.

## Core dependencies (out of scope)

- The year rollover, weather year and climate regime are engine clock authority; the UI displays them (`clock.ts:99-129`).
- Carry-over limits, auto-cancel thresholds and resume decisions are scheduler behaviour; the UI shows the outcome (`scheduler/carry-over.ts:95-110`).
- Stored quality ageing, perennial stage and certification timing are engine systems; the UI never recomputes them.
- Upkeep debt accrual, term loans and property tax are finance authority; the UI reconciles the report to them.
