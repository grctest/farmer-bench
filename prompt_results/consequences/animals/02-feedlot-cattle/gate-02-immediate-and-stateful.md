# Gate 2 — Immediate and stateful

**Verdict: Pass.**

The first persisted mutation for every required failure is a real `HerdState` field, not a
notice or a projection.

| Failure | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Incomplete ration | `feedLot.components`; `feedReserveKg` → gain multiplier clipped at Night | `feedLivestock`, `evaluateRation`, `herdDiscipline` | `source-verified` |
| Abrupt phase/ration switch | `feedLot.lastRationChangeYearIndex/Day`; `rationSwitchPenalty` latches for 7 days | `feedLivestock`, `rationSwitchPenalty` | `source-verified` |
| Frozen / empty trough | `waterReserveL`, `waterQuality` freeze read; `waterAvailability` below 1 on the next tick | `waterLivestock`, `waterAvailabilityForHerd`, `sizeWater` | `source-verified` |
| Water outage | `stockWaterOutage` returns true from a failed trough check or zero reserve; `feed` returns `WATER_EMPTY` | `stockWaterOutage`, `feedLivestock` | `source-verified` |
| Overdense pen | `overstock` derived from `head / HERD_HOUSING_CAPS.feedlot`; `stressLoad` and `dailyMortality` rise | `advanceHerdForTick`, `dailyMortality` | `source-verified` |
| Heat / cold exposure | `healthPct`, `conditionScore`, `feedReserveKg` drop through `heatFactorForHerd` / `assessColdWetNewborn` | `herdDiscipline`, `herdSufficiency` | `source-verified` |
| Manure buildup | `manureKg` accrues by `daily_manure_kg_per_head / 4` per tick; `remove_manure` debits cash | `advanceHerdForTick`, `removeManureLivestock` | `source-verified` |
| BRD / respiratory | `disease = { pathogen: 'respiratory', severity: 0.3, daysRemaining: 14, quarantined: true, withinHerdPrevalencePct }` | `advanceHerdDisease` | `source-verified` |
| Treatment + withdrawal | `treatments[]` record with `startedTick`, `withdrawalTicks`; `treatmentPrecision[]` | `recordTreatment`, `treatLivestock` | `source-verified` |
| Fire / spill incident | `herd.incident = { kind, severityPoints, history }` on the Night pass | `seedHerdIncidentsFromEvents`, `registerHerdIncident` | `source-verified` |

## Stateful evidence notes

- The feed tool credits the full reserve and does not discount by the declared phase label;
  the discount is applied at Night from persisted `feedLot.components` and `daysSinceBirth`
  (`herdDiscipline`), so a caller cannot buy back gain by naming a phase.
- `waterAvailability` covers freeze, quality, trough spaces and flow; a `waterQuality`
  seam is required for freeze to bite, and a failed trough check blocks `feed` outright.
- Pen condition is read from `herd.predation.beddingConditionPct` (default 90), so pen
  condition is only stateful once the predation seam exists (F-03).
- `livestockSaleGate` runs before any cash/head move in every outlet except
  `rehome_livestock` (F-01): `CLINICAL_SICK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`.
- A failed `remove_manure` (winter ban / frozen / snow) returns before any ledger or
  `manureKg` change, so the "first mutation" contract holds there too.
