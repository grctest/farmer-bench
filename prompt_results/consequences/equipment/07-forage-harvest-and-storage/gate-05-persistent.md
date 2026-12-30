# Gate 5 — Persistent

**Verdict: Pass.** Forage and implement damage survive ticks, phases and the 365-day crop-year boundary without a reset.

## What survives and where

| State | Persisted location | Boundary behaviour | Evidence |
|---|---|---|---|
| Implement condition / hours | `machinery.machines[].condition`, `engineHours`, `lastServiceEngineHours` | Clock only rolls `yearIndex`/`day` (`advancePhase`); machinery is not re-seeded | source-verified |
| Calibration stamps | `machinery.machines[].calibrationDays[kind]` | Absolute day ordinal (`calibrationOverdue`); year boundary makes overdue more likely, never clears | source-verified |
| Lay-up | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` | Protects through `layUpThroughYearIndex`; `machineLaidUpForYear` compares current year | source-verified |
| Repair debt / parts | `machinery.machines[].readyTick`, `partsStatus`, `workshopJobId`; ledger | Persisted; repair completes on ready tick | source-verified |
| Forage windrow | `extendedSystems.forage.fields[]` | Baled rows are removed from the working list by `beginForageCut`; unbaled rows persist and keep blocking `ALREADY_CONTAINED` | source-verified |
| Forage lot | `forage.lots[]` + backed inventory row | `lots` and `inventory` survive rollover; `depleted` only when quantity `<= 1e-9` | source-verified |
| Lot moisture / quality / grade | lot `moisturePct`, `qualityPct`; inventory `grade`, `foragePriceFactor`, `storageQuality` | Held; only Night writers or `sell_forage` transform them | source-verified |
| Combustion risk | lot `combustionRiskPct` and `heatingRisk` | Never cleared; a combustion hit consumes kg but does not remove the risk, so the lot can burn repeatedly until depleted | source-verified |
| Rot loss | inventory quantity/value; ledger `losses` | `inventory` is carried across years; no annual reset | source-verified |
| Cover / intercrop legacy | `field.intercrop.terminatedYearIndex`, `cropStand`, `weedSeedbank`, `fieldHistory` | Unterminated companion keeps `intercropFactor` competition and blocks termination credit into later years; `fieldHistory` per crop year | source-verified |
| Storage stamps | `forage.lots[].storageId`, `storageQuality.storageLossPct`, `storedYearIndex/Day` | Immutable after baling; survives rollover | source-verified |
| Receivables | `finance.cashCents`, ledger accounts | Cash/ledger persisted; no journal reset | source-verified |
| Crop history | `field.fieldHistory` | Written once per crop year; verified by `withFieldHistoryOncePerCropYear` | source-verified |
| Emergency feed once key | `notices[]` id `FORAGE-EMERGENCY-FEED-<year>` | Once per year; next year can purchase again | source-verified |
| Forage tests | `forage.tests[]` (`resultDay` is absolute ordinal) | Survives rollover; `advanceForageNight` resolves when `ordinal >= test.resultDay` | source-verified |

## Year-boundary checks (source-derived)
- `advancePhase` resets `day` to 1 and increments `yearIndex`, with no bulk reset of `extendedSystems.forage`, `machinery`, `inventory`, `ledger` or `fieldHistory`.
- `assertForageState` bounds `harvestedYearIndex <= state.clock.yearIndex` — a persisted lot from the prior year remains valid.
- `calibrationOverdue` computes the day ordinal from `yearIndex*365 + day`; the prior year's stamp becomes stale rather than fresh.
- `forageFieldCutThisYear` / `field.lastForageCutYearIndex` only block the same crop year; a leftover windrow is still blocked by the `status !== 'baled'` check (`ALREADY_CONTAINED`) across the boundary.
- Cover: an unterminated `intercrop` keeps its `plantedYearIndex`, so `intercropFactor` and `coverTerminationReady` keep reading the persisted age after the rollover (legacy persists).
- No code path resets `lot.combustionRiskPct`, `lot.moisturePct`, `lot.qualityPct`, `lot.storageId` or `field.weedSeedbank` at year end.

## Caveat
The 730-day multi-season legacy is source-derived only (clock rollover is a pure clock operation; no runtime probe).
