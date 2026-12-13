# Stage 9: Interaction with the crop enterprise it serves

Verdict: **Functional** for the plant-to-stand loop; options are real but
`no_till_coulter` is economically one-sided.

Trace: `plant` work order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts`) → `applyCropWorkOrderCompletion`
(`src/farmbench/engine/crop-completion.ts`) → `applyPlantCompletion`
(`crop-completion.ts:~850-1260`) → `createCropStand` (`crop-completion.ts:1100`)
→ persisted `field.cropStand` with `populationFactor` (`1116`), field history
(`820`) → compaction (`1167-1190`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Plant-to-stand loop persists population, depth, history | `crop-completion.ts:1100-1130` (stand), `820` (history), `planterDepthIn` stamped `registry-work-order-planting.ts:941-958, 1347` | A stand is created with valuation terms and population factor; no record-only step | source-verified |
| Uncalibrated planter changes the stand | `crop-completion.ts:905-950` | Population ×(1−0.12) and seed quality ×(1−0.0144) when overdue | source-verified |
| `no_till_coulter` 250 kg / 45,000¢ | `MACHINE_FACTORY_OPTIONS` `machinery.ts:1289-1296` | Matches; requires `plant` capability (`factoryOptionCapabilityMismatch` `machinery.ts:1351`) | source-verified |
| `precision_seed_meter` 40 kg / 85,000¢ | `machinery.ts:1297-1303` | Matches; requires `plant` | source-verified |
| Options are real factory options | `configure_machine` `machinery-configure.ts:326-351, 550-561`; `buy_machine` `machinery.ts:1258-1265` | Priced, stamped on `configure.installedOptions`/`implementWeightKg` | source-verified |
| Heavier weight feeds compaction on every acre | `crop-completion.ts:1167-1190`; `compactionUplift` in `crop-operations.ts:454-472` | Stamped weight first, catalog floor (4,500 kg) second | source-verified |
| Precision meter has an agronomic effect | `crop-completion.ts:462, 949-967` | 3% establishment bonus and a correctly scoped plate | source-verified |
| No-till coulter has a no-till benefit | searched `coulter` across `src/farmbench` | Only the option row and prose: no residue, jamming, emergence or no-till gate reads it | source-verified (absence) |

## Findings

- **NO-TILL-COULTER-DEAD** (Medium): the 45,000¢ option adds 250 kg (more
  compaction) and no planting benefit; planting on a no-till field is governed by
  the field's tillage system, not the coulter. Fix: either consume the option in
  residue/seedbed handling (e.g. reduce residue-related establishment loss) or
  drop it from the catalogue. Positive regression: fit the coulter and assert an
  improved no-till establishment factor. Negative: fit it on a tilled field and
  assert no bonus and the weight uplift still applies.
