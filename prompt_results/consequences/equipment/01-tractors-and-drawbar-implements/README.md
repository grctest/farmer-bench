# Consequence audit — tractors and drawbar implements

Source-only audit of neglected, delayed, misconfigured, contaminated, broken or unsafely
operated utility/row-crop tractors and drawbar tillage implements, traced from the
current catalog and engine through observation, paid recovery, valuation and settlement.

## Overall verdict: Partially functional

The core wear/fuel/breakdown/tillage loop is fully traced in source: service clocks
(`MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`) drive
overdue, neglect uplift and grounding at `GROUNDED_CONDITION = 40`; `tyres` and
`cultivator_depth` calibration debits bite fuel (8% and 3%) through
`calibrationFuelUpliftPct`; reserve fuel (`FUEL_TANK_RESERVE_L = 5`) and cold start
(`coldStartFailureRisk` on the `winterDiesel` flag) gate work; `breakdownHazard` /
`rollBreakdown` can stop an order with `outOfService` gating rebinding; tillage writes
`compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`,
`seedbedQuality`, `lastTillageYearIndex/Day` via `compactionUplift` and
`tillagePolicyFor`; repair is quoted, parts-delayed, downtime-charged and bounded via
`repairMachine`; resale/auction consume live condition via `machineSaleQuoteCents` /
`auctionSettlement`.

## Technical-support result: Partially functional

Fully working: triggerability through public work orders and maintenance tools;
immediate persisted mutations; bounded progressive wear/breakdown/soil damage;
propagation to paired units, queued work, fields and shared capacity; persistence of
condition, hours, odometer, calibration ordinals, compaction and residue; actionable
service/calibration/grounded/breakdown alerts; paid bounded repair; single-posting
settlement. Gaps: no live cleaning state/cost seam for residue/couplers/cooling
surfaces; no machine-fire consequence path; no fuel/hydraulic/soil spill creation,
containment or cost path; fuel-grade/contamination identity is not a persisted gate, so
contamination consequences and refusal cannot bite.

## Economic result: Partially functional

Repair economics (`repairQuoteCents`, `dealerRepairQuoteCents`, `repairPartsDelayDays`,
`repairDowntimeDays`, `repairValueGainCents`, `repairNetNavCents`), resale at live
condition, and downgraded field output are all enforced from the same persisted truth.
The gaps above mean some damage (dirty cooling, bad fuel grade, spills, fire) is free
rather than priced — recorded as findings F-T1..F-T4 (High/Medium). No mint, laundering
or double-posting path was found in the traced mechanics.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
  (`utility_tractor_75` cond 65/3200 h, `row_crop_tractor_150` cond 55/5800 h,
  `chisel_plow_12ft` and `field_cultivator_15ft` cond 60; `machineId == equipmentId` at
  opening; purchased units receive generated `machineId`s); observability `full`; herd
  detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon
  (730 for year-boundary; `realism_v1` where weather seams matter).
- No runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks,
  providers, or dispatcher calls were executed. All claims are source-derived.

## Evidence classes

- **source-verified**: every material claim cites a `src/...#symbol` read in current
  source with its caller checked.
- **committed-artifact**: `catalog/data/equipment.json` rows, persisted state shapes.
- **historical**: prior audit text, leads only.
- Runtime-probed: none (explicitly not re-probed).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Fully functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- Catalog `equipmentId` vs instance `machineId` vs `attachmentId`/`configure` stamps are
  distinguished throughout; dynamic purchased ids come from persisted state.
- `row_crop_tractor_300` (T3, 21-day lead), `subsoiler` (7-day lead) and other
  non-fleet assets enter only via acquisition, so no phantom pre-delivery capacity exists.
- Cleaning, fire, spill and fuel-contamination mechanics were not invented; each absence
  is a recorded gap with an exact file/symbol fix.
- Further detail: [causal-chain-matrix](causal-chain-matrix.md),
  [findings-and-fixes](findings-and-fixes.md), [verification](verification.md).
