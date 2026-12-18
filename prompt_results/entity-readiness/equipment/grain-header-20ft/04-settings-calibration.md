# Stage 4 — Settings and calibration (concave, fan, speed, reel/height)

**Verdict: Partially functional.** Settings are observable and bite bushels dockage, but the windows are global constants not header/crop-specific, reel and header height are not modelled, and the two loss authorities disagree at the header's published 8 kph (GH-SETTINGS, GH-LOSS-SPEED, both Medium). A non-combine header mount is refused (stage 2).

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `COMBINE_SETTING_WINDOWS` read from persisted configuration/settings | source-verified | `engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1703–1709): min concave 4, max 20, fan 600–1200, max speed **8** | pass (constant, not persisted) |
| `combineLossFromSettings` turns out-of-window settings into bushels lost | source-verified | `engine/harvest.ts#combineLossFromSettings` (354–412), dockage `price × cracked × 0.5` | pass |
| `applyCombineLoss` debits integer bushels once | source-verified | `engine/machinery-system.ts#applyCombineLoss` (1498–1598), `Math.floor(quantity × (1-loss))`, `hasCombineLossApplied` guard | pass |
| Header mismatch on a small grain is a real 18% loss, not a notice | source-verified | `harvest.ts#HEADER_MISMATCH_LOSS_PCT=18`, `#headerMismatchOutcome`; `harvestToInventory` 839–847; order ack `registry-work-order-harvest.ts#401–503` | pass |
| Calibrated combine with in-window settings loses nothing | source-verified | `machinery-system.ts` `lossPct = rawLoss - COMBINE_ROTOR_LOSS_BASE_PCT/100` when calibrated (1560–1562) | pass |
| **At 8 kph (rated speed) the two loss authorities disagree** | source-verified | `harvest.ts#combineLossFromSettings` 377–383 adds `(speed-7)*0.9` → 0.9% at 8; `machinery.ts#combineRotorLossPct` 1743–1748 uses threshold 8 → 0% at 8 | **FAIL — GH-LOSS-SPEED** |
| Reel speed and header height inside published windows | source-verified | no such fields in `CombineSettingsInput` (`harvest.ts#330–339`) or `COMBINE_SETTING_WINDOWS` | **FAIL — GH-SETTINGS** |
| Settings windows are header/crop specific | source-verified | one shared `COMBINE_SETTING_WINDOWS` across both headers | **FAIL — GH-SETTINGS** |
| Caller cannot submit an uncalibrated setting that settlement treats as calibrated | source-verified | `combineSettingsInBounds` (415–431), `calibrationOverdue` gate, machine stamp `combineSettings` | pass |

## Complete trace

- **Exposed:** `harvest_field`/`start_work_order` accept `cylinderConcaveMm`, `fanRpm`/`fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` (`parseHarvestSettingFields`, `registry-work-order-harvest.ts`); published in generated schema vocabulary. `get_machine_status` publishes `calibrationDays`, `combineSettings`.
- **Reachable:** settings carried in `WorkOrderEffectData` (499–505); `parseHarvestSettingFields` validates; frost gate separate.
- **Executed:** at completion `applyHarvestCompletion` merges machine settings + effectData + weather lodging and calls `combineLossFromSettings` (crop-completion-harvest.ts#1047); Night `applyCombineLoss` uses the machinery authorities (machinery-system.ts#1559–1563) with a once-stamp.
- **Effective:** `combineQuantityFactor = 1 - rotorLossPct/100` (1065); dockage debited per unit (1068–1071); `combineLossApplied: true` on the minted lot (1433) prevents double post.
- **Observable:** `COMBINE_SETTINGS_LOSS` notice with loss/dockage (machinery-system 1583–1595); no reel/height readout exists.
- **Settled / durable:** integer bushels, once-key stamp, invariants post-invoke.
- **Economical:** no runtime probe; 0.9% phantom loss at legal rated speed is a priced defect.

Findings: GH-LOSS-SPEED (Medium), GH-SETTINGS (Medium), GH-LOSS-INPUT (Medium).
