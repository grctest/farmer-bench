# Stage 02 — Daily generation and storage dynamics — waste duty

Gate classification: **Executed Pass; Effective Partial (F-03)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 7-day collection cadence | `waste-system.ts#WASTE_COLLECTION_INTERVAL_DAYS:20`, `#advanceWasteNightTick:315-345` |
| source-verified: Night caller | `finance/lending-night.ts:166` |
| source-verified: once-per-year `COLLECTION_MISSED` notice | `waste-system.ts:323-344` |
| source-verified: adjacent storage fill/fine live | `finance-system.ts:147`, `manure-storage.ts#advanceManureStorageNight:362-451` |
| source-verified: no waste mass capacity field | `state/types.ts:228` (`waste` seam holds collection/spills only) |

## Full implementation trace

Public tool/action: `collect_waste`, `manage_manure` (adjacent storage).

Schema/registration: collection day from tool `collectionDay` for status; Night uses state `lastCollectionDay + 7`.

Availability: `advanceWasteNightTick` no-ops when `waste` seam absent.

Handler → engine mutation: Night compares `clock.day > lastCollectionDay + 7`, appends a once-per-year miss marker and notice; spill loop posts penalties and complaint notices via `applyEffects`.

Scheduler/Night: `covenantsNight` in `finance/lending-night.ts:166` calls `advanceWasteNightTick`; storage fill runs later at `finance-system.ts:147`.

Observation/alert: status due flag; collection miss notice.

Ledger/NAV/settlement: spill fines balanced; missed collection produces a notice only, no fine.

Invariants: `assertWasteState` validates seam.

Evidence class: source-verified; no runtime probe.

## Conclusion

Daily waste dynamics are live for collection notices and spill fines. The adjacent storage fill is live but double-debits on application (F-03); waste itself has no mass/capacity to conserve.
