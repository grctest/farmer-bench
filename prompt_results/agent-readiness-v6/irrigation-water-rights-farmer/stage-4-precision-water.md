# Stage 4 — Precision water

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `set_variable_irrigation` and `schedule_fertigation` resolve once; `rates` has a typed schema (V27-03 fixed). | src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries | source-verified | Pass |
| Reachable | Bounded per-zone multipliers, inventory/cash prerequisites and machine binding gate both legs. | src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder / #createFertilizerWorkOrder | source-verified | Pass |
| Executed | `setVariableIrrigation` persists zone factors; `settleVariableIrrigation` writes per-zone settlement at completion; paired legs share activation. | src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation / #settleVariableIrrigation | source-verified | Pass |
| Effective | VRI settlement divides the ordered depth across zone acreage share (F27-01), so zoned fields receive less water than paid for; caller zone maps cannot fabricate hidden moisture. | src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation | source-verified | Partial |
| Observable / recoverable | Zone factors and settlement are observed; fertigation rollback on failed booking is specific. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Zone settlement persists on the field seam; invariants validate sensing/water state. | src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState | source-verified | Pass |
| Repeatable / economical | Second VRI/fertigation cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the water-depth apportionment defect (F27-01) under-waters zoned fields relative to charges.

## Findings touching this stage

- **F27-01 (High):** zone depth is `appliedMm * zoneAcres / totalAcres` while charges use full `appliedMm`.

See [findings-and-fixes.md](findings-and-fixes.md).
