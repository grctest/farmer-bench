# Drought well-capacity irrigation-supply farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`
Lens: an active drought discounts well capacity (and should raise pumping energy), so a farm with a valid water right can still be refused irrigation.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** Drought is a live supply constraint on well capacity: severity comes from persisted event state, `wellCapacityMm` applies a 25% cut at full severity, `checkIrrigationFeasibility` refuses an over-capacity pass with a named tool, and completion clamps and discloses what it could not deliver. But severity ignores the seeded climate regime, pumping energy has no drought term, and the lazily created well is 3,000 LPM against a 150 LPM catalog domestic well, which makes the capacity refusal weak in normal play.

## Technical result

- Orientation: `get_water_status` publishes per-source drought severity/availability/capacity and per-field `wellCapacityMmAtAcres` at the current severity plus `pumpedTodayMm` (`src/farmbench/tools/registry/water.ts:115-310`); `get_field_status` carries `fieldWaterBudget` with `droughtSeverity` and `droughtAdjustedWellCapacityLpm` (`src/farmbench/tools/registry/observability.ts:637`; `src/farmbench/engine/water-rights.ts:2118-2194`).
- Severity: `droughtSeverityForState` reads the active `drought` event's magnitude (`src/farmbench/engine/water-rights.ts:310-319`).
- Feasibility: permit acreage, annual remaining mm and `wellCapacityMm(...) - pumpedToday` are checked; `WELL_CAPACITY_EXCEEDED` carries `enablingTool: 'irrigate_field'` and remedies (`src/farmbench/engine/water-rights.ts:643-779`, refusal `753-768`).
- Settlement: completion re-checks capacity at the completion clock, clamps applied mm, posts energy once to utilities for the pumped depth, and records the irrigation event (`src/farmbench/engine/water-rights.ts:1670-2035`, clamp notice `1762-1778`, energy `1858-1877`, posting `2018-2034`).
- Broken/partial: severity ignores the seeded drought regime (WELL-02); energy never rises with drought (WELL-01); the implied well is 3,000 LPM while the catalog domestic well is 150 LPM (WELL-03); no water-supply counterfactual lens exists (WELL-04); water-right NAV is a flat 1,000 cents/acre against a much higher purchase cost (WELL-05).

## Economic result

Runtime not re-probed, so no measured profit. Statically: a drought event cuts deliverable well depth by up to 25% and a regime-drought year cuts nothing; purchased rights cost `2,500/ML + 100/LPM + 1,000/acre` (`src/farmbench/tools/registry/water.ts:360-370`) but are marked at 1,000 cents/acre (`src/farmbench/engine/scoring.ts:369`, `413-423`), and the reference scripted year is unprofitable on seeds 1-3 (`README.md:3`). The drought-vs-normal cash delta is unmeasured and has no committed lens.

## Document index

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: severity, discounted capacity, energy |
| [02-severity.md](02-severity.md) | Severity from active event state |
| [03-feasibility.md](03-feasibility.md) | Capacity refusal and enabling tool |
| [04-energy.md](04-energy.md) | Pumping energy per delivered litre |
| [05-profit.md](05-profit.md) | Drought yield/cash penalty vs counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 1, Medium 4, Low 4 (see [findings-and-fixes.md](findings-and-fixes.md)).
