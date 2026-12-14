# Year boundary and multi-season memory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Year boundary panel and an end-of-run season recap exist, but there is no New Year briefing, no source-year attribution per carried item, no advisory-versus-persisted labels in the UI, and the engine carryover itself carries only paused work orders.

## What the prompt asks for

- A carried ledger, not a fresh start: every legacy item with its source year and current effect.
- Advisory is not debt: projections (weed seedbank, compaction uplift) labelled and never priced as persisted damage.
- One NAV basis: the year-end and new-year opening NAV reconcile.
- Debt is neither forgiven nor doubled: unpaid obligations carry, post once and show interest.
- Standing follows the player: a buyer default or neighbour complaint changes next year's terms.
- Disease and holds still bind: a carried quarantine or withdrawal still refuses a sale.
- Nothing resets silently: a field that clears at the boundary is reported as a gap.
- Surfaces: Year-end summary, New Year briefing, Journal, Records carryover filter, field history tab, perennial block card, buyer standing card; `end_phase` in Manual.
- Feedback: a late-season preview of what will carry and what each fix removes; the summary and briefing repeat the same numbers; prior-year notices archived; duplicate postings explained; unavailable numbers said plainly.
- Progression from a one-field first briefing to deliberate carry management.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| New Year briefing with carried items | no | no | no | `SeasonRecap` fires only when the run completes (`GameScreen.tsx:249`, `GameScreen.tsx:1027`); no year-open surface |
| Source year and current effect per item | no | no | no | `carryoverRows` flattens keys into path labels (`carryover-plan.ts:166`); no year or effect field |
| Advisory distinguished from persisted | no | no | no | `advisoryProjection` and `settlementBasis` exist in the engine (`observe.ts:2322`, `observe.ts:2335`) but are not projected to the UI |
| Year-end and opening NAV reconcile | partial | partial | no | `carryoverDelta` compares desk and context cash/debt/NAV (`finance-desk.tsx:263`, `carryover-plan.ts:193`) with a caption, but no bucket list and no links |
| Payable carries once with interest | partial | no | no | Payables appear as records in the finance portfolio; no interest marker, due day or duplicate-charge copy |
| Standing change attributed | no | no | no | Buyer standing is a bare list (`market-depth.tsx:271`); no event that moved it |
| Carried hold refuses a sale | no | no | no | No year-boundary note reaches the market gate or the herd header |
| Cleared state reported as a gap | no | no | no | Nothing compares closing and opening state beyond cash/debt/NAV |
| Prior-year notices archived | no | no | no | Engine notices (`observe.ts:1731`) are not in `TurnContext` (`protocol.ts:1191`); deadlines drop `dueYearIndex` (`journal-panel.tsx:370`) |
| Field history across seasons | partial | no | no | `FieldHistoryView` seasons with year and yield (`protocol.ts:1061`) read by `fieldHistoryRow` (`crop-plan.ts:447`) |
| Perennial block card with age and history | partial | no | no | `blockPlan` shows block, crop, acres and age (`perennial-plan.ts:128`); payback and history are not carried |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- `src/_astro/src/components/game/finance-desk.tsx:808` is the only year-boundary surface, and it is a generic flatten of `desks.carryover`: at most 40 rows (`carryover-plan.ts:34`), grouped money/count/state/other, with no source year, no enabling action and no section totals. The prompt's "carried ledger" is a key-value dump.
- The engine's `CarryoverObservation` (`observe.ts:3055`) contains only paused or overdue work orders, and `carryoverObservation()` (`observe.ts:3130`) never fills the optional `lifecycleAges`. Soil legacy, disease, perennial debt, stored lots, money and standing never reach the briefing.
- `carryover-plan.ts:43` admits the delta note: "the carryover rows explain them, not a UI guess" - but most NAV deltas have no matching row, so the promise fails in practice.
- Advisory and persisted values share one panel with no chip: `advisoryProjection` (`observe.ts:2335`) is never rendered, and `pest-desk.tsx:391` is the only place that labels a forecast as advisory.
- No late-season preview exists. The player discovers what carried after the boundary, not before it, and cannot trade a cost now for a cleaner opening.
- No payable wall: `financeCalendar` reads deadlines but there is no principal/interest/due-day row with "what happens if unpaid".
- No standing card with the event that moved it; `neighbours-desk.tsx` shows a band from record fields only.
- Notices are absent from the Guided Farm entirely: `TurnContext` carries alerts and deadlines (`protocol.ts:1197`) but not notices, so a prior-year notice cannot be archived or opened.
- `end_phase` is in the action catalog (`action-catalog.ts:936`) but no boundary-specific confirmation or briefing follows it.

## Proposed UX

- **Year-end summary (late-season card):** appears at the last week, titled "What will carry into year N+1". Four sections in a fixed order - Money, Soil and disease, Stored and living, Standing and notices - each with a one-line total and a rank by money then deadline. Every row shows name, source year, current value, "what reads it this year" and the enabling action.
- **New Year briefing (modal on first turn of the year):** the same sections reopened with "carried from year N" chips. A sticky header repeats the closing and opening NAV buckets and the delta. A footer has "Plan the first week" which pins the top three rows to the plan tray.
- **Carryover row:** one row per item: icon by kind (soil, disease, lot, herd, money, standing, notice), name, `Y2 -> Y3` stamp, value with unit, reader line ("blocks livestock sales"), and a primary action button. Advisory rows use a dashed border with a "projection" chip and the model that produced them.
- **Advisory row:** "Projection - does not change your farm" in the row, with a "what it would be if persisted" line only when the engine publishes one.
- **Payable wall:** each obligation as principal, interest marker, due day and consequence; paying shows the interest stop on the paid part.
- **Standing card:** buyer and neighbour rows with band, the event that moved it (ticket id or complaint id) and next year's term.
- **Perennial block card:** age, training system, crop load, yield history and payback, with the prune action and its cost.
- **Notices card:** this year's notices only, each with its year stamp; a prior-year notice is shown greyed under "Archived" with a link to the current row.
- **Primary flow:** late-season preview -> choose fixes (rip, prune, treat, repay) -> each fix shows cost and expected reduction -> boundary -> briefing repeats the same items with the same numbers -> first planned action.
- **Empty state:** "The first year has nothing to carry yet. The briefing fills as seasons end."

## Data and server needs

- Extend `CarryoverObservation` (`observe.ts:3055`) from work orders to a typed list: `{ id, kind, sourceYearIndex, value, unit, effect, advisory, sourceRecordId, enablingTool }`, and fill `lifecycleAges`.
- Project `carryover` as a typed `CarryoverView` instead of `unknown` (`protocol.ts:954`, `observation.ts:635`); group by section with totals rather than by JS value kind.
- Project the year stamp and enabling tool on `DeadlineObservation` rows (`observe.ts:1759`) through to the Journal.
- Add `notices` (with `yearIndex`, `date`, `enablingTool`, archived flag) to `TurnContext` (`protocol.ts:1191`) or fold them into alerts with a year stamp.
- Add `advisoryProjection` and `settlementBasis` to the wire context so the UI can label projections (`observe.ts:2322`).
- Add NAV buckets for both closing and opening sides so `carryoverDelta` (`carryover-plan.ts:193`) can show the same buckets and link each delta to a record.
- Add interest, due day and posted-once state to payable records, and the standing event id to buyer/neighbour projections.
- Keep `redactSeeds` (`observation.ts:69`); year stamps, holds and amounts must survive redaction.

## Accessibility

- Keyboard path: year-end card -> section -> carryover row -> source record -> action; the briefing traps focus and returns it to the farm on close.
- Carried and advisory states are icon plus text plus year stamp, never colour alone; advisory uses a dashed border and a word, not only a tint.
- Numbers carry units and basis (cents, bu, days); NAV buckets are listed, not implied by a total.
- Reduced motion: the year transition is a static summary with no sweeping animation; the briefing appears fully rendered.
- Plain words for carryover, seedbank, compaction, standing and payable with first-use glossary links (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** a year is a long cycle, actions late in one season affect the next, and a projection is not a promise.
- **Likely misconception:** "A new year is a clean start." The briefing must look like the old year's ledger reopened with the same numbers, not a fresh dashboard.
- **First success:** finding one carried item in the briefing and clearing it with a planned action in the first week.
- **Teaching order:** notices -> soil legacy -> stored lots -> disease and holds -> debt -> standing -> perennial blocks.
- **Safe practice:** practice mode with a two-year run and a labelled projection beside its persisted field.

## Usability risks

- **A stale notice reads as a current deadline** - prevention: year-stamped notices with an archive state; recovery: the Journal shows only current rows and links the archive.
- **A projection is read as a debt** - prevention: a distinct projection chip and "does not change your farm" copy; recovery: the field record separates persisted and advisory values.
- **Carried items are buried in a long briefing** - prevention: sections ranked by money and deadline with a one-line summary at the top; recovery: a Records carryover filter.
- **Trust risk: NAV changes at rollover with no explanation** - prevention: closing and opening show the same buckets and a delta line; recovery: each delta links to its record and an unexplained delta is shown as "unexplained" rather than rounded away.

## Emotional experience and pacing

- **Before:** seasonal fatigue mixed with the urge to finish things.
- **During:** the weight of reading the briefing - some earned, some preventable.
- **After:** resolve when the carry is planned; relief when it is smaller than feared.
- **Peak and ending:** the peak is a briefing that is fully legible and fully attributed; the ending is the first planned action of the new year. Remove the feeling of being ambushed.

## Juice and feedback moments

- **Year wraps** (level 3, once per boundary): the summary gathers into one dated card with the year stamp; reduced motion: static card; sound: a low seasonal bell, opt-in.
- **Carryover row stamps** (level 1): each row receives its "from year N" chip as it is read, in document order; reduced motion: chips present immediately; sound: none.
- **Obligation paid** (level 2): the payable line settles to zero and the interest marker dims; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Briefing complete** (level 2): the footer turns from "unplanned" to "3 planned" as rows are pinned; reduced motion: text change only; sound: none.

## Open questions

- How long can the New Year briefing be before a student stops reading it, and does ranking by money or by deadline keep them longer?
- Should advisory projections share a screen with persisted carryover at all, or live one layer down?
- Which carried item should the game force the player to confront first - the most expensive or the nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every carried item names its source year, current effect and enabling action.
- [ ] Advisory projections are visually and verbally distinct from persisted damage.
- [ ] No carried field resets silently at day 365; a cleared field is reported as a gap.
- [ ] The closing and opening NAV reconcile on one basis, and an unexplained delta says so.
- [ ] A carried obligation posts once, with no duplicate charge, and shows its interest.
- [ ] A carried hold or quarantine still refuses a sale in the new year.
- [ ] A prior-year notice is archived and linked, never shown as a current deadline.

## Core dependencies (out of scope)

- Rollover order, carryover durations and which stamps persist are engine rules; the briefing displays them.
- NAV, forced-liquidation and terminal payout bases are engine scoring truth.
- Standing, buyer terms and community multipliers are engine models; the card shows the result.
- Perennial profiles, rotation intervals and soil legacy factors are engine calibration; the UI reads them.
- The seedbank, compaction and disease carry models are engine calibration; the UI must label them as projections.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `src/_astro/src/components/game/finance-desk.tsx:808` is the only year-boundary surface, and it is a generic flatten of `desks.carryover`: at most 40 rows (`carryover-plan.ts:34`), grouped money/count/state/other, with no source year, no enabling action and no section totals. The prompt's "carried ledger" is a key-value dump.
  - The engine's `CarryoverObservation` (`observe.ts:3055`) contains only paused or overdue work orders, and `carryoverObservation()` (`observe.ts:3130`) never fills the optional `lifecycleAges`. Soil legacy, disease, perennial debt, stored lots, money and standing never reach the briefing.
  - `carryover-plan.ts:43` admits the delta note: "the carryover rows explain them, not a UI guess" - but most NAV deltas have no matching row, so the promise fails in practice.
  - Advisory and persisted values share one panel with no chip: `advisoryProjection` (`observe.ts:2335`) is never rendered, and `pest-desk.tsx:391` is the only place that labels a forecast as advisory.
  - No late-season preview exists. The player discovers what carried after the boundary, not before it, and cannot trade a cost now for a cleaner opening.
  - No payable wall: `financeCalendar` reads deadlines but there is no principal/interest/due-day row with "what happens if unpaid".
  - No standing card with the event that moved it; `neighbours-desk.tsx` shows a band from record fields only.
  - Notices are absent from the Guided Farm entirely: `TurnContext` carries alerts and deadlines (`protocol.ts:1197`) but not notices, so a prior-year notice cannot be archived or opened.
  - `end_phase` is in the action catalog (`action-catalog.ts:936`) but no boundary-specific confirmation or briefing follows it.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
