# Stage 3: gestation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Night gestation clock | advance_one_day / end_day | clock tools | `advanceHerdGestation` (livestock-breeding.ts:233) | `advanceHerdForTick` (livestock-tick.ts:663) via `createLivestockSystem` | herd `breeding.daysBred` | due-date alerts | n/a | livestock-tick.ts, livestock-breeding.ts | source-verified |
| Species BREEDING_WINDOWS | n/a (engine table) | `BREEDING_WINDOWS` defined once, 6 readers | Authoritative cow 283 / ewe 147 / doe 150 / sow 114 days | Night tick | no mutation | n/a | n/a | livestock-breeding.ts:36 | source-verified |
| Loss risk and rebreeding | get_herd_status | `gestationLossProbability` live on Night tick | `advanceHerdGestation` carries fractional litter accumulator | Night | herd status after loss | alerts | n/a | livestock-breeding.ts, livestock-systems.md | source-verified |
| Scheduled parturition | get_advanced_reproduction_status | `forecastOnly: true` row | Not the birth authority | Night AI resolver | n/a | readout marks forecast | n/a | advanced-reproduction.ts:415 | source-verified |

## Complete source trace

`BREEDING_WINDOWS` is the single authority for gestation length; `advanceHerdGestation` is called by `advanceHerdForTick` from the live livestock tick, and `advanceGestation` is the individual-female helper reached by the husbandry tool. `gestationLossProbability` is the live sire/dam risk (baseline 0.01 with condition/health/disease adders) and the fractional litter accumulator converges on the published curve (`lat.md/livestock-systems.md:17`). The scheduled parturition row is explicitly forecast-only (C-02).

## Stage findings

- C-02: scheduled item does not trigger birth.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
