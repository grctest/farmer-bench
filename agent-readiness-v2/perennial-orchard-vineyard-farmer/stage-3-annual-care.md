# Stage 3 — Annual care

**Question:** Are `prune_perennial_block` and `thin_perennial_fruit` genuinely exposed, reachable and functional paid actions in their windows, bounded to once per year, and does the agent learn when a window is missed?

**Answer:** Yes at the engine level: both are registered, phase-visible, post real ledger entries, mutate the block, enforce wrap-around windows and once-per-year guards, and surface overdue alerts. The remaining gaps are discoverability of the window itself, a misleading error code on a blockless field, and the fact that missed-care penalties have no in-season consequence for this persona.

## Intended design

`lat.md/crops#Orchard and perennial husbandry` calls `pruneBlock` and `thinFruit` "windowed, annual, paid actions," with `PERENNIAL_PROFILES` publishing "dormancy and thinning windows." `perennialBlockAlerts` "surfaces overdue care" into observation (`src/farmbench/engine/observe.ts:687`). Windows are the orchard analogue of crop timing gates (`lat.md/crops#Planting timing and weather losses`) and work-order windows (`lat.md/scheduler`).

## What works now

- Both tools are registered (orders 148 and 149, phase `M/A/E`, domain `field_work`) with real arg schemas (`fieldId`, and `cropLoadPct` for thinning) (`src/farmbench/tools/registry/perennial-blocks.ts:58-95`). They are in the morning tool list with no `available` predicate.
- `pruneBlock` validates a `0 ≤ cropLoadPct ≤ 100` range on thinning, posts a real labor/cash ledger entry and writes `lastPruneYearIndex`/`lastPruneDay` (`src/farmbench/engine/perennial-blocks.ts:218-257`, shared `applyBlockWork` at `:307-340`). Probe: day-9 prune on apple cost 960,000¢ and returned `OK`.
- `thinFruit` writes `lastThinYearIndex`/`lastThinDay` and the rounded `cropLoadPct` (`src/farmbench/engine/perennial-blocks.ts:260-304`). Probe: day-9 thin returned `PRECONDITION_FAILED` (day 9 is outside the apple thin window 100–160); day 200 thin also `PRECONDITION_FAILED`, and day-200 prune `PRECONDITION_FAILED` — window enforcement is real via the inclusive wrap-around `inWindow` (`:139-141`).
- Once-per-year bounds compare against `clock.yearIndex` (`:234-236`, `:280-282`) using the persisted `last*YearIndex`, so a second pass in a year is refused.
- `perennialBlockAlerts` emits one medium "needs dormant pruning" and one low "needs fruit thinning" alert per block until its year index is recorded (`src/farmbench/engine/perennial-blocks.ts:534-567`); the status tool reports `alerts: perennialBlockAlerts(state).length` (`registry:207`). Probe after establishment: `alerts:2`.
- Cash insufficiency is checked before posting, so a missed payment yields `INSUFFICIENT_FUNDS` rather than a negative ledger (`:241-243`, `:287-289`).

## What is broken or missing now

1. **Windows are not in the observation or tool result (still-open).** Alerts say only "apple block on F-001 needs dormant pruning/thinning" with no `dormantStartDay/dormantEndDay` or `thinStartDay/thinEndDay`. Since `PERENNIAL_PROFILES` is code-only and `get_crop_guide` has no orchard bulletin (stage 1), an agent can only learn windows 350–70 / 100–160 by trial and error or by reading source.

2. **An out-of-window miss is an opaque `PRECONDITION_FAILED` (still-open).** The failure data is just `{fieldId}` (`registry:70-72`, `:90-92`); there is no `expectedWindow`, `nextOpenDay` or `lastDoneYearIndex`, unlike the `lockedUntilPhase` convention in `lat.md/tools`.

3. **Missing care has no in-season penalty for this persona (still-open).** Skipping pruning multiplies `perennialBlockFactor` by 0.85 for that year (`src/farmbench/engine/perennial-blocks.ts:510`); skipping thinning leaves `cropLoadPct` at target. Because the persona's block never reaches bearing within the horizon (stage 5/7) and the only other consumer of the factor is an annual `CropStand` it will not plant, the practical penalty inside 365 days is effectively zero. `perennialBlockAlerts` checks only year equality, not lateness, so severity never escalates.

4. **`UNKNOWN_FIELD` conflates "no field" with "no block" (still-open, v1 F8).** `pruneBlock`/`thinFruit` return `UNKNOWN_FIELD` when the field exists but `perennialBlock === undefined` (`src/farmbench/engine/perennial-blocks.ts:226`, `:269`). Note the newer `harvestBlock`/`removeBlock` already return `NO_PERENNIAL_BLOCK` for this case (`:384`, `:443`) — the care tools simply were not updated.

5. **Care is not work orders (still-open, by design).** Both actions mutate state synchronously rather than via `createWorkOrder` → `advanceWorkOrder` → `completeWorkOrder`, bypassing the scheduler's capacity/qualification/carry-over machinery (`lat.md/scheduler#Work orders`) and preventing an agent from scheduling a future prune or seeing it in the work-order view.

## Exact fixes

- Add `window:{startDay,endDay}` and `nextOpenDay` to `get_perennial_status` output and to `perennialBlockAlerts` messages (source `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#perennialBlockAlerts`).
- Return structured failure data `{code:'PRECONDITION_FAILED', expectedWindow, lastDoneYearIndex, nextOpenDay}` from `pruneBlock`/`thinFruit` and pass it through the tool entries (`src/farmbench/tools/registry/perennial-blocks.ts`).
- Distinguish `NO_PERENNIAL_BLOCK` from `UNKNOWN_FIELD` in both engine functions (as `harvestBlock`/`removeBlock` already do) and register the code in `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.
- Escalate alert severity with days past window open and apply a compounding quality/yield penalty to the orchard lot (`src/farmbench/engine/perennial-blocks.ts#harvestBlock`) so a missed window matters inside a bearing year.
- Either add `prune_perennial_block`/`thin_perennial_fruit` work-order operations to `WORK_ORDER_OPERATIONS`, or document the direct-action exception in `lat.md/scheduler` and `lat.md/crops`.

**Severity:** Medium — the actions work; the agent cannot plan them from the public information surface and they are inconsequential inside the scored year. See [findings-and-fixes.md](findings-and-fixes.md) S-06, S-07.
