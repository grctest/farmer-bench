# Stage 6 — Crop loss and quality

## Scope

Whether pressure surviving treatment reaches the persisted potato lot's quality or harvested yield,
and whether a severe PVY/blackleg outbreak visibly lowers grade or bushels and settles at every
sale outlet.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Persisted pressure channel for PVY/blackleg | **FAIL** | No field/stand member is written for these profiles; `cropStand.infectionPressure` comes from late blight only (stage 4) | source-verified |
| Grade effect | **FAIL** | Potato grading is `potatoBlightTimingAdjustment` + `potatoBlightQuality` + `potatoExcessNitrogenGradeFactor` (`crop-quality.ts`), driven by the bespoke `potatoBlightPressure`; no PVY/blackleg input | source-verified |
| Yield effect | **FAIL** | `fieldPestQuality` uses `selectedProfile` = `potato_late_blight`; `pestSettlementEconomics` only runs for non-disease profiles (`crop-completion-harvest.ts:1443-1452`), so disease loss is entirely from the potato blight branch | source-verified |
| Harvest settlement of pvy loss | **FAIL** | `crop-completion-harvest.ts:1236-1258` hard-codes potato to `potatoBlightTimingAdjustment`; `settlementProfile` (1433) cannot be provisional | source-verified |
| Sale outlets enforce same persisted truth | N/A | No pvy artifact exists to enforce; every outlet reads the same persisted lot (`food-safety`/`sell` gates untouched) | source-verified |
| Economic report (`pestEconomics`) covers provisional | **FAIL** | `pestEconomics` is `undefined` when `diseasePressure <= 0`; for potato it is late blight only and is keyed to `potato_late_blight` | source-verified |

## Trace

- Field state: `FieldCropQualityState.blightPressure` (`crop-quality.ts:87-121`) is the only potato
  disease pressure persisted; it is computed from `potatoBlightPressure` (temperature, rain,
  canopy, prior potato seasons), not from `PEST_PROFILES`.
- Yield: `biologicalYield` folds `fieldPestQuality`; no provisional profile reaches it.
- Lot: `harvestToInventory` receives `quality.valueFactor`, `gradingFactor`, `diseaseFactor`
  (`potatoBlightTimingAdjustment`); no PVY/blackleg field.
- Every sale outlet consumes the resulting lot grades; because no PVY/blackleg grade exists, the
  loss is not settled anywhere.

## Stage verdict

**Not functional** — a severe "PVY" or "blackleg" pressure read cannot lower potato grade or
bushels; only late blight can.
