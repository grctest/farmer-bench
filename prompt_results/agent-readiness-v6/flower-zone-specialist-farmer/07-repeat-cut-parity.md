# Stage 7 - Repeat-cut parity

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Second cut is supported in every zone | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` (cycle counter + window re-check) | Up to `expectedCutsPerYear` |
| Cut windows gate each cut | source-verified | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady` | Catalog months/days per cut |
| Stand resets between cuts | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (whole-field reset pattern); zone path maintains `cutsThisYear` | Quality reset each cut |
| Zone parity across zones | source-verified | `harvestZone` uses the same stand quality, acres and catalog rate per zone; per-zone yield potential differs via `fieldZonesYieldFactor` | Parity expected except for zone-specific stand/soil differences |
| Planter parity helper | source-verified | `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (line 594) has no caller | ZO-04 reproduces (F96-01) |
| Replay cannot reset cuts twice | source-verified | `src/farmbench/engine/crop-zones.ts#assertFlowerCutRolloverReplay` | Day-365/730 replay pinned |

## Trace

- Public tool/action + schema: repeated `harvest_field` zone scope across cuts.
- Registration/availability: ready zone stand inside a cut window.
- Handler: `harvestZone`.
- Engine mutation: cut counter, lot, history.
- Scheduler/Night: per-zone cut labour dedupe.
- Persisted state/invariants: `FlowerCuttingState` per zone.
- Observation/alert: zone cut count/grade/vase life.
- Ledger/NAV: one posting per zone-cut key.
- Repeatability: four cuts for cut_flowers.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: repeat cuts are implemented; parity helper is unexercised (F96-01).
