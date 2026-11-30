# Stage 6 — Hazard and condition interplay (mineral farmer)

**Stage verdict: Fully functional.** `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path reach condition, mortality and observations; prior "uncalled hazard helper" concern refuted.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Feed hazard trigger with live caller | `feedHazardTrigger:91` (caller `:129`, `livestock-depth.ts`) | source-verified | pass (refutes prior) |
| Hazard health factor / ration hazard / condition & mortality | `feedHazardHealthFactor:149`, `assessFeedHazard:313`, `conditionDrift:136`, `dailyMortality:194` | source-verified | pass |
| Night active-feed-lot path | `advanceHerdForTick` (`livestock-tick.ts`) | source-verified | pass |

## Complete trace

- **Public tools:** `manage_livestock action=feed` with hazard inputs (`mycotoxin`, `abrupt_switch`, `species_cross_use`, `copper_mismatch`).
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** hazard flags persisted on feed lot.
- **Scheduler / Night caller:** `advanceHerdForTick` consumes hazard via `feedHazardHealthFactor`, `assessFeedHazard`.
- **Persisted state / invariants:** condition/mortality state; `assertLivestock`.
- **Observation / alert:** hazard readouts.
- **Ledger / NAV:** health/survival changes valuation.
- **Repeatability:** repeated feeding cycles.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
