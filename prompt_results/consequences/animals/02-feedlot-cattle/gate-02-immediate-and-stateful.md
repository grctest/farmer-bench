# Gate 2 - Immediate and stateful

**Verdict: Pass (source-verified).** The first material effect of each feedlot omission is a
persisted mutation on real state, not a notice or a projection.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` actions `feed`, `water`, `treat`, `shelter`, `remove_manure`, `remediate_pen`, `clean_incident`; `manage_water` actions `fill/test/treat/thaw/repair` |
| Registration/availability predicate | `manage_livestock`/`manage_water` available while `state.livestock.length > 0`; phase `M/A/E` |
| Handler | `registry-livestock.ts#feedLivestock`, `#waterLivestock`, `#removeManureLivestock`, `#cleanIncidentLivestock`, `#remediatePenLivestock`; `registry-livestock-husbandry.ts#treatLivestock`; `registry-livestock-followups.ts#shelterFollowup` |
| Engine mutation | feed: inventory lot debited, `herd.feedLot.components/phase/bunkCmPerHead/lastRationChange*` and `feedReserveKg/value` written; water: `waterReserveL`, `waterQuality`; treat: `treatments[]`, `treatmentPrecision[]`, optional `individuals[].healthStatus/withdrawalUntil*`; shelter: `shelterKind`; remove manure: `manureKg` down; remediate: `predation.beddingConditionPct = 95` and care stamp; clean incident: `incident.severityPoints` down |
| Scheduler/Night caller | Next tick `livestock-tick.ts#advanceHerdForTick`: `updateLivestock` consumes reserve, `settleMortality` writes `mortalityHeadLost`/`tickMortalityDebt`, `disease`/`withinHerdPrevalencePct`, `clinicalSick`, `conditionScore`, `healthPct`, `manureKg` |
| Persisted state | `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `waterQuality.frozenFraction`, `healthPct`, `conditionScore`, `conditionScoreHistory`, `disease`, `individuals[]`, `treatments[]`, `treatmentPrecision[]`, `clinicalSick`, `manureKg`, `predation.beddingConditionPct`, `tickMortalityDebt`, `thermalFactor`, `realizedLossCents` |
| Observation/alert | Same-tick tool data (`rationComplete`, `bunkCode`, `waterSizingCode`, `treatmentId`, `withdrawalTicks`); next observation `get_herd_status` + reserve/withdrawal alerts + Night notices |
| Recovery action | Correct the same seams with feed/water/treat/shelter/remediate/clean |
| Buyer/disposal outlet | Downstream only; no sale can read the caller's claim instead of the persisted seam |
| Ledger/NAV settlement | Immediate cash posts: water test/treat/thaw/repair, treatment (handler does not post), shelter fee, pen remediation 3,500 c, incident cleanup 450 c/point, manure removal contractor cost; NAV moves with `herd.valueCents` write-downs and inventory/feed value |
| Source and evidence class | Symbols above; **source-verified** |

## First persisted mutation by trigger

| Trigger | First persisted mutation |
|---|---|
| Incomplete ration | `feedLot.components` missing a required line -> Night `gainMultiplier *= outputMultiplier` (0.45, or 0.7 substitute-only) |
| Abrupt phase switch | `feedLot.lastRationChangeYearIndex/Day` -> `rationSwitchPenalty.active` -> `healthPenalty += 0.6/day` for 7 days |
| Frozen trough | `waterQuality.frozenFraction` -> usable water share -> `waterSufficiency` down -> condition/health/mortality |
| Overdense pen | refused at buy or move; a full pen (60/60) still carries density 1 into heat, disease-hazard and welfare space score |
| Heat/cold spell | `thermalFactor`, `thermalFactor` penalty, `tickMortalityDebt`, `conditionScore` offset |
| Skipped manure removal | `manureKg` rises every tick; storage Night fills facilities; overflow fines |
| Untreated sick animal | `disease` stamped (severity 0.3, 14 days, `quarantined: true`), `individuals[].healthStatus` SEIR |
| Treatment failure | `treatmentPrecision[]` failure record -> `clinicalSick = true` |
