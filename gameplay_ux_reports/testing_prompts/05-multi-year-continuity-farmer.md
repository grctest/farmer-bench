# Multi-year continuity farmer (2-3 year horizon) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/05-multi-year-continuity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the HUD names the year and the day within the horizon, the Money desk already reads the carryover projection into grouped rows and reconciles the opening change, and stored lots, perennials and certifications have their own desks; but there is no New Year review, no per-item persisted/expired/cancelled/aged ledger with days, no work-order carry-over view and no stewardship report or in-game year comparison.

## What the prompt asks for

- The clock continues deterministically - day numbering, weather year, climate regime and season seed - with no off-by-one at day 365.
- Paused and overdue work orders persist or end as documented, auto-cancel at the stated day counts, and resume only after fresh-state re-validation.
- Stored crop quality ages across the boundary, and the numbers are shown.
- A perennial block moves from juvenile to bearing, and its yield history stays bounded and readable.
- Certification days remaining, audits, FSA enrolment and payment days, and retention windows continue rather than reset.
- Lease renewal notice day, a missed notice recurrence, upkeep debt, term loans and property tax follow the farm into the next year and appear in the stewardship report.
- Snapshots, archives and hashes stay chain-valid, and a year-on-year comparison is possible because the runs are comparable.
- Every carried item appears in the review tagged persisted, expired, cancelled or aged, with the day it happened.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Clock continues, year visible | partial | partial | partial | Season ribbon with year/month/day/phase (`season-journey.tsx:10-41`), progress day of horizon (`farm-summary.tsx:62-70`); no boundary state or off-by-one check |
| Work-order carry-over with counters and limits | no | no | no | Engine publishes `pausedDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen` (`observe.ts:3126-3160`); flattened into unlabelled rows (`carryover-plan.ts:161-172`) |
| Stored quality ages, before and after | partial | partial | no | Lot passport (`storage-desk.tsx:365`) and lot quality (`lot-quality.ts`); no boundary before/after pair |
| Perennial stage progression | partial | partial | no | Perennial desk renders blocks and stands (`perennial-desk.tsx:20-22`, `:80`); no stage-change review |
| Certification, audits, FSA days continue | partial | partial | no | Certification desk, program timeline (`programs-desk.tsx:154-207`), finance calendar (`finance-desk.tsx:1073-1087`); never gathered into one review |
| Lease notice, upkeep debt, loans, property tax carry | partial | partial | no | Lease wizard, loan table and obligations (`finance-desk.tsx:1089-1169`, `:1020-1045`); no carry-over synthesis |
| Stewardship report | no | no | no | Nothing renders a year-level commitments page |
| Year comparison, comparability labelled | no | no | partial | `CompareScreen` compares benchmark runs; the in-game year has no comparison view |

## Gaps

- The carryover panel is a flattened dump. `carryoverRows` walks the bounded record to at most 40 rows (`carryover-plan.ts:34`, `:161-172`) and silently drops the rest; it groups by value type (`:174-186`), not by farm meaning, and nothing tags a row persisted, expired, cancelled or aged with its day.
- The opening-change table is honest but thin: three lines (cash, debt, NAV) appear only when both sides are reported (`carryover-plan.ts:188-213`), with the note that the rows explain them rather than a UI guess (`:43-44`) - good trust language, but no per-item explanation.
- There is no New Year review. The year boundary lives as one panel inside the Money desk (`finance-desk.tsx:808-915`); the season recap is end-of-season (`season-recap.tsx:50-165`), and no surface summarizes what persisted, expired, cancelled or aged.
- Work orders have no player-facing queue. They appear only inside the Equipment desk (`equipment-desk.tsx:450`) and the machine dossier (`machine-dossier.ts:543-...`), so a paused order cannot be inspected, resumed or cancelled as a carried thing.
- The engine's carryover observation covers only paused/overdue work orders (`observe.ts:3126-3160`); stored lots, perennials, certifications, leases and upkeep are not in the same record, so the UI cannot show them together even if it wanted to.
- No stewardship report exists, and no year comparison exists inside the game; `CompareScreen` is a benchmark surface and carries no same-seed guarantee for a farm year.
- The HUD hard-codes "Standard · scored" (`farm-summary.tsx:39`), so even the year's ruleset is not stated where the year is named.

## Proposed UX

- **New Year review (milestone dialog at the boundary):** one scrollable page with a short header ("Year 2 begins · day 366") and four tagged groups - Persisted, Expired, Cancelled, Aged - each row with an icon, a plain label, the day, and the source desk. Only the first group expands by default; anything expired or cancelled is pinned at the top.
- **Continuity ledger:** one row per carried thing - a stored lot with quality before -> after, a perennial block with its stage, a certification with days remaining, a lease with its notice day, upkeep debt with the haircut - each expandable to its desk.
- **Work-order carry-over card:** paused and overdue orders with a counter against the documented limit ("paused 42 of 60 days"), a resume check that shows pass or the failing condition, and Resume / Cancel as explicit choices.
- **Stewardship report:** commitments, renewals, debt and soil/cover history in plain language, exportable as text - the bridge from one year to the next.
- **Year comparison:** two years side by side (NAV, score, key state) only when seed, ruleset and version match; otherwise an honest "not comparable" card with the differing field.
- **Winter to-do strip** in the week before the boundary: expiring certification, lease notice window, grain near shelf life, deferred upkeep, each with a next action.
- **Empty state:** "No year has turned yet. The first boundary is on day 366." with a preview of the winter list.
- **Primary flow:** notice the winter list -> renew, sell, service or pause -> confirm with cost-now versus cost-after -> read the review -> plan the next year from the stewardship report.

## Data and server needs

- `desks.carryover` is bounded and untyped (`observation.ts:625-639`, `carryover-plan.ts`); add a typed per-item shape: `subject`, `category` (lot, perennial, certification, lease, upkeep, order), `status` (persisted, expired, cancelled, aged), `day`, and the before/after values where they exist.
- Surface the work-order carry-over fields already published (`pausedDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen`, `observe.ts:3130-3160`) as typed rows with the resume condition, not as flattened labels.
- Return a truncation flag and total when the row cap is hit, so the review can say "showing 40 of N".
- Expose snapshot-chain validity and comparison eligibility (seed, ruleset, version) for the year pair.
- Keep `redactSeeds` (`observation.ts:77`) applied; the comparison card names the seed's comparability, never the seed value.

## Accessibility

- Keyboard path through the review timeline and each continuity row; the dialog traps focus and Escape closes it (`season-recap.tsx:59-66` is the pattern to reuse).
- Status is icon + text + colour: persisted check, expired ring, cancelled pause, aged clock - never colour alone.
- Dates are shown as both day numbers and season names; durations as counts and words.
- Reduced motion: no rolling numbers at the boundary; the review is a static list.
- Quality percentages and currency in tabular figures with units.

## Player mental model and learnability

- **Prerequisites:** a year has a cycle, and some things renew, some rot, some come back bigger.
- **Likely misconception:** the new year is a fresh start where everything resets. The correction: the review shows exactly what carried, and the empty case is explained rather than assumed.
- **First success:** at the first boundary, find one thing you saved (a certification renewed, grain sold) and one thing you let age, both explained.
- **Teaching order:** clock rollover -> stored quality -> work-order carry-over -> certification and lease -> upkeep and debt -> stewardship report.
- **Safe practice:** Practice mode across two years with a small farm; the review is read-only and every renewal is previewed.

## Usability risks

- **A reset is assumed to be a bug** - prevention: the review labels each item and cites the documented behaviour; recovery: the item links to its desk.
- **An auto-cancel goes unnoticed** - prevention: cancelled items are pinned in the review and the inbox; recovery: re-issue from the order history.
- **Stored quality is trusted as unchanged** - prevention: before and after sit side by side; recovery: the curve explains the drop.
- **Two years are compared that are not comparable** - prevention: the comparison names the seed, ruleset and version and refuses mismatches; recovery: the reason is shown.
- **The carryover dump is read as complete** - prevention: the truncation count; recovery: the full record is one filter away.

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
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The year boundary commits every phase with no skipped day and no off-by-one at day 365.
- [ ] Every carried item appears in the review as persisted, expired, cancelled or aged, with its day.
- [ ] A resume after carry-over re-checks the fresh state before it applies.
- [ ] Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.
- [ ] A broken snapshot chain or mismatched comparison shows an honest unavailable state, not a fabricated number.

## Core dependencies (out of scope)

- The year rollover, weather year and climate regime are engine clock authority; the UI displays them.
- Carry-over limits, auto-cancel thresholds and resume decisions are scheduler behaviour; the UI shows the outcome.
- Stored quality aging, perennial stage and certification timing are engine systems; the UI never recomputes them.
- Upkeep debt accrual, term loans and property tax are finance authority; the UI reconciles the report to them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The carryover panel is a flattened dump. `carryoverRows` walks the bounded record to at most 40 rows (`carryover-plan.ts:34`, `:161-172`) and silently drops the rest; it groups by value type (`:174-186`), not by farm meaning, and nothing tags a row persisted, expired, cancelled or aged with its day.
  - The opening-change table is honest but thin: three lines (cash, debt, NAV) appear only when both sides are reported (`carryover-plan.ts:188-213`), with the note that the rows explain them rather than a UI guess (`:43-44`) - good trust language, but no per-item explanation.
  - There is no New Year review. The year boundary lives as one panel inside the Money desk (`finance-desk.tsx:808-915`); the season recap is end-of-season (`season-recap.tsx:50-165`), and no surface summarizes what persisted, expired, cancelled or aged.
  - Work orders have no player-facing queue. They appear only inside the Equipment desk (`equipment-desk.tsx:450`) and the machine dossier (`machine-dossier.ts:543-...`), so a paused order cannot be inspected, resumed or cancelled as a carried thing.
  - The engine's carryover observation covers only paused/overdue work orders (`observe.ts:3126-3160`); stored lots, perennials, certifications, leases and upkeep are not in the same record, so the UI cannot show them together even if it wanted to.
  - No stewardship report exists, and no year comparison exists inside the game; `CompareScreen` is a benchmark surface and carries no same-seed guarantee for a farm year.
  - The HUD hard-codes "Standard · scored" (`farm-summary.tsx:39`), so even the year's ruleset is not stated where the year is named.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
