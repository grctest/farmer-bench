# Gate 2 — Immediate and stateful

Recovery's first effect changes persisted treatment, hold, residue, repair, grade, stand or head state. Evidence class: **source-verified**.

## Trace tuples

### R-WD treat a herd

| Field | Value |
|---|---|
| Public tool | `manage_livestock treat` (`herdId`, `product`, dose/route/duration, `animalIds`) |
| Handler | `registry-livestock-husbandry.ts` treatment branch |
| Engine mutation | `recordTreatment` row (`TRT-<herd>-<tick>`), per-head `withdrawalUntilDay`, optional mastitis clear |
| Persisted state | `HerdState.treatments[]`, individuals |
| Observation | herd `withdrawal` detail, sale-gate countdown |
| Recovery | wait out ticks; no tool shortens them |
| Gate | `saleGateForHerd`/`livestockSaleGate`, `lotWithdrawalProbe` |
| Ledger | veterinary debit / cash credit |
| Exact symbol | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining` |

### R-HYG clean one sprayer

| Field | Value |
|---|---|
| Public tool | `manage_sprayer clean` (`machineId`) |
| Handler | `tools/registry/sprayer-hygiene.ts` |
| Engine mutation | `cleanSprayer`: clears that machine's residue record and machine-field contamination map; recomputes `contaminationByField[field]` as the strongest remaining machine; charges 4,000 c |
| Persisted state | `extendedSystems.sprayerHygiene` |
| Observation | `sprayerHygieneAlerts`, `manage_sprayer status` |
| Gate | `sprayChangeoverRefusal` at spray booking; `sprayEfficacyMultiplier` for efficacy |
| Ledger | repairs/expense debit / cash credit |
| Exact symbol | `sprayer-hygiene.ts#cleanSprayer`, `#contaminationFactor` |

### R-REP repair

| Field | Value |
|---|---|
| Public tool | `repair_machine` |
| Handler | `machinery-repair.ts:90-439` |
| Engine mutation | condition gain, `outOfService`, `readyTick`, `repairTimeDays`, resume list, parts consumed |
| Persisted state | machine fields |
| Observation | quote in result, `REPAIR_COMPLETED` |
| Recovery | express, yard, shop job |
| Gate | `machineCapabilityVerdict` |
| Ledger | repairs debit = parts + labour; cash credit labour; inventory credit parts |
| Exact symbol | `machinery.ts#machineRepairQuote` |

### R-DRY dry a lot

| Field | Value |
|---|---|
| Public tool | `manage_storage dry_batch` |
| Engine mutation | moisture reduced conserving dry matter, heat damage share, grade recompute, age clock restart, batch record |
| Persisted state | lot moisture/grade, `dryingBatches` |
| Gate | `effectiveGradeForLot` at every outlet |
| Ledger | fuel + commercial fee once |
| Exact symbol | `drying.ts#dryGrainLot`, `#recordFinishedDryingBatch` |

### R-CULL partial removal

| Field | Value |
|---|---|
| Handler | `livestock-value.ts#removeHeadAndValue` |
| Engine mutation | head/value removed, cohorts re-apportioned by largest remainder |
| Persisted state | herd head/value, movement row |
| Invariant | `valueRemoved + remaining == startingValue`; zero head forces zero value |
| Exact symbol | `removeHeadAndValue`, `#apportionHead` |

## Verdict

Gate 2 passes.
