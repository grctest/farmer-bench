# Stage 6 — Crop loss and quality

**Verdict: Not functional (entity-specific).** No PVY/blackleg pressure survives
treatment into persisted potato lot quality or harvested bushels. A severe
outbreak of either profile cannot visibly lower grade or yield, because the
potato disease loss is computed exclusively from `potatoBlightPressure`. (PP-02
High, PP-03 High.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `pestSettledValueFactor`, `pestSettlementEconomics`, `diseaseSeverityYieldFactor`, `potatoBlightTimingAdjustment` exported. |
| R | fail (entity) | No state input carries PVY/blackleg pressure into harvest completion. |
| X | pass (generic) / fail (entity) | Harvest completion runs, but potato branch ignores these profiles. |
| F | fail | `diseaseFactor` from late blight only; `pestValueFactor` forced to 1 for diseases. |
| O | partial | `harvestReport.infectionPressure` publishes blight pressure; no PVY/blackleg loss published. |
| S | fail (entity) | Lot `valueCentsPerUnit`/grade never reflect PVY/blackleg. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Blight pressure source | `crop-completion-harvest.ts:1106-1119` | source-verified | `blightPressure = clamp(cropQuality?.blightPressure ?? 1−cumulativeQuality, + solanaceous successor pressure)`. |
| Potato disease branch | `crop-completion-harvest.ts:1165-1188` | source-verified | `diseasePressure = blightPressure`; grade from `potatoBlightTimingAdjustment`. |
| Value factor | `crop-completion-harvest.ts:1358-1379` | source-verified | `pestValueFactor = ... kind === 'disease' ? 1 : pestSettledValueFactor(...)`; `settledValueFactor` multiplies `diseaseFactor`. |
| Economics stamp | `crop-completion-harvest.ts:1389-1398, 1580` | source-verified | `pestEconomics` attached to lot but does not alter `valueCentsPerUnit` for diseases. |
| Sale outlets | `src/farmbench/engine/direct-channels.ts`, `marketing-channels.ts`, `elevator.ts` | source-verified (scope guard) | Outlets consume the lot's persisted `valueCentsPerUnit`/grade; no PVY/blackleg-specific gate exists to enforce. |
| Source disclaimer | `pests.ts:442-444` | source-verified | Grade effects "need a dedicated persisted pressure channel and are not claimed." |

## Complete trace

- **Persisted loss input:** the only disease pressure that reaches a potato lot
  is `field.cropQuality.blightPressure`, stamped from `potatoBlightPressure`
  (`agronomy.ts:1541-1552,1567-1570`). PVY/blackleg pressure is never written to
  `FieldCropQuality`.
- **Grade/yield:** `potatoBlightTimingAdjustment` produces `diseaseGrade`
  (`sample`/`US No. 2`) and `diseaseFactor` from blight pressure and protectant
  timing (`crop-completion-harvest.ts:1178-1188`). `diseaseFactor` is folded into
  `settledValueFactor` (1372) and then the lot's `valueCentsPerUnit`
  (verified pattern in the white-mould audit at 1465–1469). There is no
  equivalent term for PVY/blackleg.
- **Treatment relief:** `potatoBlightProtectantWindow` and
  `potatoBlightTimingAdjustment` credit only a fungicide within the blight
  window. PVY's 0.55 and blackleg's 0.50 efficacy are never applied to a
  realised loss — they appear only in advisory `pestLossBand` and the stamped
  `pestEconomics`.
- **Every sale outlet:** since no lot carries a PVY/blackleg loss, there is no
  outlet-specific enforcement to trace; all outlets read the same lot value,
  which is late-blight-adjusted only. This is a single-source failure, not an
  outlet-by-outlet divergence — fixing stage 4/6 at settlement will propagate
  to all outlets because they share the lot.
- **Observation:** `harvestReport` publishes blight-derived `infectionPressure`;
  an advisory `pestPressure` seam publishes a PVY projection with
  `settlementInput: false` (`observe-alerts.ts:3989-4003`) — honest, but not a
  realised loss.

## Findings

- PP-02 / PP-03 (High) — persisted channel and settlement fold missing.
- PP-05 (Medium) — no stage window for these profiles, so no grade-downgrade
  deadline is disclosed for them.

See [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes). Runtime
behaviour was not re-probed; no dispatcher probe.
