# Consequence audit — planters and seeding

Source-only audit of neglected, delayed, miscalibrated, misconfigured, contaminated or
broken planting equipment (`planter_8row`, `planter_16row`, `potato_planter_4row`),
traced from the current catalog and engine through observation, paid recovery,
valuation and settlement.

## Overall verdict: Partially functional

The core calibration/seed-error/emergence/fuel loop is fully traced: a lapsed `planter`
debit yields 12% seed error (`UNCALIBRATED_SEED_ERROR_PCT` via `planterSeedErrorPct`),
squared into `unevenEmergencePenaltyPct`, plus 8% draft fuel
(`UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`) inside bounded `calibrationFuelUpliftPct`;
planting settlement consumes seed error, emergence penalty, `plantingSeedbedFactor`
(with `downForceEstablishmentFactor`), `calibratedPlantingYieldFactor`,
`crustingEmergenceLossFraction` and `compactionUplift`; cold/wet/void paths run through
`calibratedPlantingSoilTempGate`, `plantingFrostStandFails`, `replantTriggered` and
`FINAL_PLANTING_VOID_FACTOR = 0.7`. Wear, breakdown (`breakdownHazard`/`rollBreakdown`
with paired-unit gating), repair (quoted, parts-delayed, downtime-charged, bounded) and
resale from live condition (`machineSaleQuoteCents`/`auctionSettlement`) are all enforced.

## Technical-support result: Partially functional

Fully working: triggerability for omission/delay/misuse/misconfiguration/breakdown;
immediate persisted mutations; bounded progressive seed-error/emergence/wear/fuel/
compaction/breakdown mechanics; propagation to tractor, seed supply, field zones,
stands, workers, contractors and shared capacity; persistence of hours, calibration
ordinals, compaction and failed stands; actionable planting/calibration/breakdown
alerts; paid bounded recalibration/repair/reseed/replant; single-posting settlement.
Gaps: seed/fertilizer contamination has no persisted identity consumed by settlement or
buyer gates (`SeedLotState` carries lotKey/germination/vigor/purity/harvestYear but no
contamination flag); cleaning of meters/discs/cups/boxes has no live cost path;
fire/spill paths are absent.

## Economic result: Partially functional

Miscalibration and mistiming are priced (yield loss, fuel uplift, replant cost, repair
bills, discounted resale/collateral from the same truth). Contaminated seed, uncleaned
meters and fire/spill damage are unpriced — recorded as findings F-P1..F-P3
(High/Medium). No mint, laundering or double-posting path was found in traced mechanics.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
  (`planter_8row` cond 65, `machineId == equipmentId`; `planter_16row` T2/21-day lead
  and `potato_planter_4row` T2/28-day lead/crop-scope `potato` enter via acquisition;
  purchased units get generated `machineId`s); observability `full`; herd detail;
  baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon
  (730 for year-boundary; `realism_v1` for zone/grid paths).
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
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- Catalog `equipmentId` vs instance `machineId` vs `attachmentId`/`configure` stamps
  distinguished throughout; the potato planter is covered as a full row, not an aside.
- Shared seed, tractor, field, labour and finance systems are coupling paths only.
- Contamination, cleaning-cost, fire and spill mechanics were not invented; each absence
  is a recorded gap with an exact file/symbol fix.
- Further detail: [causal-chain-matrix](causal-chain-matrix.md),
  [findings-and-fixes](findings-and-fixes.md), [verification](verification.md).
