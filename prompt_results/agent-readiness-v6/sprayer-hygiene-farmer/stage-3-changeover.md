# Stage 3: Changeover — sprayer-hygiene farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Incompatible-residue detection, priced cleanout, cash gate, `UNCLEANED_CHANGEOVER`, explicit `uncleanOverride`, and whether cleaning actually clears contamination.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer action=clean` (`field_work`, `M/A/E`) | source-verified |
| Provider schema / aliases | `action`, `machineId`, `machine_id` present in fallback; `verb` alias read by handler but absent from fallback | source-verified |
| Dispatcher validation | `changeoverReason` called in `createSprayWorkOrder` at `registry-work-orders.ts:1471`; override read at `:1472-1473` | source-verified |
| Handler | `tools/registry/sprayer-hygiene.ts:64-83` (clean) | source-verified |
| Engine mutation | `engine/sprayer-hygiene.ts#cleanSprayer` (341-405) clears residue, recomputes `contaminationByField` from per-machine maps, debits 4,000 cents via `pay()` | source-verified |
| Scheduler / Night caller | `drainSprayerForLayUp` (414-463) mirrors cleanout on lay-up without a second cash posting | source-verified |
| Persisted state / invariants | `CLEANOUT_COST_CENTS=4_000`, `CLEANOUT_LABOUR_HOURS=0.5`, cash gate at line 353; `assertSprayerHygieneState` bounds records | source-verified |
| Observation / alert | Residue alert at `sprayerHygieneAlerts:658-666`; blocking reason returned as `code:'UNCLEANED_CHANGEOVER'` with data | source-verified |
| Ledger / NAV / scoring | Balanced `crop_protection` debit / `cash` credit in `pay()` (148-171) | source-verified |

## Positive path

After spraying product A with a registered machine, `recordSprayResidue` (`crop-operations.ts:997`) writes residue; a later `spray_field` with product B computes `changeoverReason !== undefined` and is refused with `UNCLEANED_CHANGEOVER` unless the caller explicitly passes `uncleanOverride`. `manage_sprayer action=clean` then clears residue and posts the fixed cost.

## Negative / guard path

Override is never silent: `createSprayWorkOrder` stores `uncleanOverride` in the work-order effect (`:1706`), and `applySprayWorkOrder` calls `recordContamination` only when that flag is true (`crop-operations.ts:984`). Insufficient cash → `INSUFFICIENT_FUNDS` with pristine state; unknown machine → `NOT_FOUND` plus `enablingTool:'manage_sprayer register'`.

## Exact source citations

- `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`, `#cleanSprayer`, `#recordContamination`, `#contaminationFactor`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (1471-1480, 1706)
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (965-1000)

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-36-3 (Medium):** `applySprayWorkOrder` calls `recordContamination(settled, order.fieldId, clock, seed)` **without** `machineId` (`crop-operations.ts:984`). `recordContamination` therefore writes only `contaminationByField` and leaves `contaminationByMachine` empty. `cleanSprayer` clears the machine map and recomputes field debits from other machines' maps, which are also empty, so the override contamination debit is **not removed by cleaning**. `sprayEfficacyMultiplier` is likewise called without `machineId` (`crop-operations.ts:712`), so the field-level debit persists for every machine. Fix: pass the resolved `machineId` into both calls and read the per-machine debit at completion.
