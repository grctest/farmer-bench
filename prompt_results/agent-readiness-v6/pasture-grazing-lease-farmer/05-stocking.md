# Stocking

## Scope

Trace animal-unit conversion, aggregate pasture acres, sustainable density, condition penalty and mortality uplift into the livestock tick; verify that overstocking is enforceable and observable rather than caller-labelled.

**Stage status: Partial — the density calculation, condition penalty and mortality uplift are live and state-derived, but the acreage allocation and herd aggregation are exploitable.**

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and relevant provider schema | Registration / availability | Handler → engine computation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Animal-unit conversion | No input; pure constant table | `auPerHeadForSpecies`; used by tick and views | `AU_PER_HEAD_BY_SPECIES` maps beef/dairy 1.0, feedlot 0.6, sheep 0.2, swine 0.4, layer 0.005, broiler 0.004 | Night livestock tick | No state | Used in density readout and tick | No posting | `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `#auPerHeadForSpecies` — SV |
| Aggregate pasture acres | Read only; no public input | `grazeablePastureAcres` called from tick and observation | Sums `pastureAcres` for fields with standing forage; falls back to all assigned acres when all are bare | Night livestock tick; observation recompute | `FieldState.pastureAcres`/`forageKgHa` | `get_observation.infrastructure.derived.pastureAcres` | No posting | `src/farmbench/engine/housing-grazing.ts#grazeablePastureAcres` — SV |
| Density and sustainable threshold | No input; state-derived | `stockingDensityAuHa` | `head * AU/head / (acres * 0.404686)`; sustainable AU/ha by species (beef/dairy/feedlot 2, sheep 3, layer/broiler 4, swine 3) | Tick at Night; observation | No persisted density; recomputed | `get_observation.stocking` rows show density, sustainable, overstocked, caps | No posting | `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#sustainableAuPerHaForSpecies` — SV |
| Condition penalty | No input; state-derived | `overstockingConditionPenalty` | Zero at/below sustainable; linear to cap 2 points at 2× sustainable; passed as `grazingPenalty` into health/condition adjustment | Night tick (`adjustedHealthPct` / `finalizeHerdTick`) | `HerdState.conditionScore` / healthPct changes | No explicit overstock alert; `get_observation.stocking.conditionPenalty` | No posting until mortality/purchase | `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — SV |
| Mortality uplift | No input; state-derived | `overstockingMortalityUplift` | Penalty × 0.01 capped at 0.05; added to `grazingMortality / 4` on Night in `settleMortality` | Night tick | `HerdState.head` through `settleMortality`/`removeHeadAndValue` | `get_observation.stocking.mortalityUplift`; no dedicated alert | Mortality write-off path if integer death occurs | `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` — SV |
| Caller-labelled overstock check | None | No tool argument sets density or overstock | All reads derive from persisted `head`, species and pasture acres | n/a | n/a | n/a | n/a | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — SV |

## Complete trace

1. `advanceHerdForTick` computes `pastureAcres = grazeablePastureAcres(fields)` before consuming forage. It calls `pastureIntake`, which debits fields sequentially until `remainingKg` is zero.
2. It then computes `grazingDensity` for the herd from `head * auPerHead / (pastureAcres * 0.404686)`, derives `grazingPenalty` and `grazingMortality` from the shared bands, and passes those into the health/mortality paths.
3. On Night, `settleMortality` adds `grazingMortality / 4` to the daily mortality rate; `finalizeHerdTick` records the health/condition consequence and any mortality write-off. The same density and penalty are exposed in `get_observation.infrastructure.derived.stocking`.
4. Overstocking is therefore **enforceable** (state-derived penalty and mortality) and **observable** via `get_observation`, but not by a caller label. The gate does not prevent a grazing action; it prices the consequence.
5. Two observable defects remain: `pastureIntake` stops at the first field that satisfies demand while `pastureAcres` includes every field (F1), and every herd is measured against the full acreage rather than sharing it (F14). The observation also lists confined herds in `stocking` whenever any pasture exists.
6. If one herd is split into two entries, each sees the full denominator; total animal units are not aggregated. `overstockingConditionPenalty` and `overstockingMortalityUplift` are independently applied per herd, so splitting avoids the aggregate uplift.
7. No overstocking notice is emitted by `observe-alerts.ts`; the only grazing health notice in the livestock tick is `PADDOCK_PARASITE_LOAD` at load ≥ 0.3.

## Findings touched

- **F1 (Medium):** sequential field intake vs aggregate acreage lets extra fields dilute density.
- **F14 (Medium):** shared pasture is not allocated across herds, and non-grazing herds are included in the readout.

Runtime behaviour was not re-probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Functional.** `pastureGrazingGroups` shares one pasture/paddock denominator and aggregates animal units across grazing herds; confined non-grazing herds are excluded (F14). Multi-field intake now spreads proportionally across eligible fields consistent with the density denominator (F1). Verified by the F14/F1 regression tests and the updated `p2-environmental-observability` stocking test.

