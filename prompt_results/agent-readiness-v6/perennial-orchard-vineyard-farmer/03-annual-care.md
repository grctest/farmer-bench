# Stage 3 — Annual care

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Partially functional.** Dormant pruning is a real, windowed, once-per-season, paid action
whose completion clears persisted frost injury and restores the 15% prune penalty in
`perennialBlockFactor`. Fruit thinning is windowed, paid and once-per-year, but it can
never improve the quality factor: the block opens at the target crop load and the only
crop-load term in the factor is a penalty for loads *above* target. The winter-injury stamp
that makes pruning valuable is live at Night. Care-window alert arithmetic is misleading
outside the open window.

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `registry/perennial-blocks.ts#perennialBlockToolEntries` lines 239-357 | One `prune_perennial_block` (146.7) and one `thin_perennial_fruit` (146.8), `M/A/E`, closed schemas (`fieldId`/`field_id`; thin requires `cropLoadPct`) | source-verified |
| Reachable | `registry.ts#availableToolsForState`; `engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` | No state predicate; window + once-per-season/year guards + cash check | source-verified |
| Executed | tool invoke → `pruneBlock`/`thinFruit` → `applyBlockWork` → `postLedgerEntry` | One ledger posting per accepted action; dispatcher invariants after commit | source-verified |
| Effective | `perennialBlockFactor` (lines 1466-1515) | Prune season check multiplies 0.85 when missing; frost injury multiplies up to 0.5 drag; crop load only penalizes above target | source-verified |
| Observable / recoverable | `perennialBlockAlerts`; `careWindowData`; `blockWinterInjuryPctForCold` | Alerts carry window, next open, enabling tool; tool refusals carry `expectedWindow`/`windowOpen`/`nextOpenDay` | source-verified |
| Settled / durable | `applyBlockWork`; `assertExpansionState`; `recordBlockWinterInjury` | Stamps persist across ticks and the year boundary through `lastPruneSeasonStartYear`; no ledger move for injury | source-verified |
| Repeatable | `pruneBlock` | Wrap-around season identity allows at most one prune per dormant season; a 365-day run can touch two seasons (day 1–70 tail and day 350–365) | source-verified |

## Trace

1. **Public tools and schemas.**
   - `prune_perennial_block`: hand-written closed schema, `fieldId`/`field_id`/`dry_run`,
     `allOf` requiring one field spelling; `REQUIRED_TOOL_ARGS` names it (registry.ts line 594).
   - `thin_perennial_fruit`: hand-written closed schema, `fieldId`/`field_id`,
     `cropLoadPct` (number), `dry_run`; `allOf` requires field and `cropLoadPct`
     (registry.ts line 593; fallback alias table line 230).
2. **Registration and availability.** Unique entries in `TOOL_REGISTRY`; no `available`
   predicate; phase `M/A/E`; `field_work` is a dry-run domain.
3. **Handler.** Both gate on `PERENNIAL_OWNER_HOURS` (prune 2 h, thin 2 h), call the engine,
   and charge owner hours on success. Refusals echo `careWindowData` (expected window,
   `windowOpen`, `nextOpenDay`) in the tool result.
4. **Engine mutation.**
   - `pruneBlock` (lines 512-563): requires a block, a known profile,
     `inWindow(clock.day, dormantStartDay, dormantEndDay)` and no prune already stamped for
     the current care season (`careSeasonStartYear` + `lastPruneSeasonStartYear`); charges
     `acres × pruneCostCentsPerAcre` to `labor`/`cash`; stamps `lastPruneYearIndex`,
     `lastPruneDay`, `lastPruneSeasonStartYear`; clears `frostInjuryPct` to 0 and stamps
     `lastFrostInjuryYearIndex`.
   - `thinFruit` (lines 566-609): requires block, profile, finite load 0..100, thin window,
     and `lastThinYearIndex !== clock.yearIndex`; charges `acres × thinCostCentsPerAcre`;
     writes `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`.
   - `winterInjuryStampedField` (lines 760-777) is called by
     `src/farmbench/engine/agronomy.ts#createAgronomySystem` at lines 1370-1375 with the
     field frost floor and `context.completedClock`; `blockWinterInjuryPctForCold` (lines
     733-751) requires the Night phase, a provisional-hardiness crop, no injury already
     stamped this year, and observed cold below `FROST_CROP_HARDINESS_C`; it stamps
     `25%` injury per °C below hardiness, clamped 1..100.
5. **Scheduler / Night caller.** No work orders. Night: the agronomy stamp; every 30th
   day, structure wear. Care alerts are rebuilt each observation.
6. **Persisted state and invariants.** Prune/thin/injury fields on
   `PerennialBlockState`; validated by `assertExpansionState` (crop load and history) and
   the wellbeing hours bound in `invariants-extra.ts` (line ~2884).
7. **Observation / alert.** `perennialBlockAlerts` raises prune, thin, frost-injury,
   disease, and unharvested-year alerts with enabling tools; the field view publishes
   `nextTool`; the tool results publish the window.
8. **Ledger / NAV settlement.** Care debits `labor` and credits `cash` (balanced), and
   lowers NAV by the cash spent; the quality effect reaches harvest value through
   `perennialBlockFactor`, not through the ledger.

## Care findings

- **PO-03 (Medium, partial mechanic).** `cropLoadPct` has only two writers: establishment
  (target) and `thinFruit` (caller value). The only reader is the penalty
  `load > target → × (1 − min(0.25, (load − target) × 0.005))` (lines 1484-1487). Since the
  block starts exactly at target, thinning at target changes nothing, thinning lower
  changes nothing, and only an over-target value (which the agent itself must set) is
  penalized. The annual thin alert and its cost therefore buy no quality. Worse, the
  once-per-year guard means an over-target thin is irreversible for the year and locks in
  up to a 25% factor penalty. Either crop load should rise naturally with a heavy set
  (making thinning meaningful) or the thin action should earn a distinct positive term;
  today it is a pure cost.
- **PO-07 (Medium, observability).** `daysPastWindow` (lines 1621-1627) reports time since
  the *last* window closed as "days late" even before this year's window opens: apple
  thin window 100-160 at day 50 reports 255 days late (365 − 160 + 50) and severity
  medium, while `nextWindowOpen` correctly says day 100. It also labels the 270 days
  between a wrap window's close and its next open as "late" while the next opening is
  days away. `nextWindowOpen` returns `startDay` even when a wrap window is open right now
  (day 50 for dormant 350-70). The tool-side `careWindowData` computes `windowOpen`
  correctly, so the alert and the tool disagree.
- **PO-14 (Low).** Frost injury is keyed to the calendar year
  (`lastFrostInjuryYearIndex === clock.yearIndex`), not the dormant season. A prune on day
  10 (season −1) suppresses a fresh injury stamp through day 365, including the start of
  the next dormant season the prune did not cover.
- Prune is the one care action with a clear payoff: without it the factor carries ×0.85;
  with it the penalty is removed and any frost injury is cleared. The cost is real
  (24,000 c/ac apple at 40 ac = 960,000c), so the action is priced and meaningful.
