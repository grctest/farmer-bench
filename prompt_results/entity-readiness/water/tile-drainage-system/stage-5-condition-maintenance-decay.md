# Stage 5 — Condition, maintenance and decay

**Stage verdict: Partially functional (source-verified).** Maintenance and
condition are live at Night, but the annual decay is exactly cancelled by the
day-1 upkeep credit and the inspection fields are dead state.

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Annual tile maintenance | `tileAnnualMaintenanceCents(field) = round(acres × 250)`; 0 when untitled | `tile-drainage.ts:817-822` |
| Annual waterway maintenance | `waterwayAnnualMaintenanceCents(field) = round(acres × waterwayFraction × 1,200)` | `tile-drainage.ts:824-829` |
| Night caller | `advanceDrainageNight` (called by `runNightAutomations`, `automation.ts:575`, itself called from the Night scheduler at `scheduler/index.ts:2326`) sums both and posts once on `clock.day === 1` | `automation.ts:334-438` |
| Ledger | debit `utilities`, credit `cash` for `annualMaintenanceCents`, then `cashCents = accountBalanceCents(ledger,'cash')`; also emits a `DRAINAGE_MAINTENANCE` notice | `automation.ts:402-438` |
| Decay | `decayTileCondition(field, years)` = `max(0.35, condition − 0.015 × years)`, applied only to `tileInstalled` fields | `tile-drainage.ts:752-771` |
| Night decay feed | `drainageNightEffects(..., years: clock.day === 1 ? 1 : 0)` → `decayed` | `automation.ts:357-378`, `tile-drainage.ts:941-943` |
| Upkeep credit | on day 1, `upkeep(condition) = min(1, condition + TILE_CONDITION_DECAY_PER_YEAR)` is added back to tile and waterway condition | `automation.ts:383-398` |
| Effective coefficient | condition multiplies design coefficient, so a lower condition would drain less | `tile-drainage.ts:264-283` |
| Inspection stamps | `applyTileRepairCompletion` writes `lastTileInspectionDay`/`lastTileInspectionYear` | `crop-interventions.ts:195-218` |
| Inspection readers | none in `src/`; `repair_tile` tool does not write them; no producer of a `repair_tile` work order exists | grep over `src/farmbench` |

## Findings

- **F-02 (Medium)** — `decayTileCondition` subtracts 0.015 on day 1 and the very
  next statement in `advanceDrainageNight` adds 0.015 back
  (`upkeep(effects.decayed.tileCondition)`), raising condition to exactly its
  pre-decay value (clamped at 1). Net change across years is 0, so the 0.35
  floor and year-over-year degradation are unreachable; only a blowout changes
  `tileCondition`.
- **F-04 (Medium)** — `lastTileInspectionDay`/`lastTileInspectionYear` are
  written only by the unreachable work-order completion path; the live
  `repair_tile` tool never stamps them and no reader exists (TD-03).
- **F-05 (Medium)** — the annual maintenance ledger posting has no cash guard
  (see stage 11).
