# Stage 5 — Management practices: best and worst

**Outcome:** fully functional (source-verified). The sorghum intervention set is wired:
seedbed, downforce, spray coverage/REI, residue/mulch, no-till refusal, machine
configuration and header coverage.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Prepared seedbed bonus (same-year only) | source-verified | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` | pass |
| Depth / downforce priced | source-verified | `engine/crop-interventions.ts#downForceEstablishmentFactor` | pass |
| 70,000 seeds/ac + 0.85 stand fraction applied | source-verified | `crop-completion.ts` population factor; `seed-populations.ts#seedPopulationForCrop` | pass |
| 35 L/ha reference seed rate | source-verified | `sorghum.json` `fs25_reference_seed_rate` | pass |
| Scouting before spray / resistance gate | source-verified | `tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `application-constraints.ts` | pass |
| Label / PHI / REI compliance | source-verified | `crop-interventions.ts#reiEntryOutcome`; `application-constraints.ts` | pass |
| Sprayer calibration / spray efficacy | source-verified | `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `sprayer-hygiene.ts#sprayEfficacyMultiplier` | pass |
| No-till field refuses `till` order | source-verified | `crop-operations.ts#applyFieldOperationCompletion`; field-work registry guard | pass |
| Residue/mulch credit reaches soil state | source-verified | `timing-curves.ts#MULCH_BONUS_CROPS` includes sorghum; `soil.ts#residueFateCreditForBiomass` | pass |
| Corn header scope includes sorghum | source-verified | `catalog/data/equipment.json` `corn_header_8row.crop_scope` includes `sorghum`; `machinery.ts#headerCoversCrop` | pass |
| Combine setting windows | source-verified | `machinery.ts#COMBINE_SETTING_WINDOWS`; `#checkMachineConfigure`; `harvest.ts#combineLossFromSettings` | pass |
| Blocked work recoverable | source-verified | `tools/harvest-gates.ts`; work-order activation refusal codes | pass |

## End-to-end trace

- **Tools**: `plant_field`, `spray_field`, `till`, `configure_machine`, `get_machine_status`.
- **Handler**: `registry/field-work.ts`, `registry-work-order-activation.ts`,
  `registry/machinery-configure.ts`.
- **Engine mutation**: `crop-interventions.ts` factors; `crop-operations.ts`
  completion handlers; `soil.ts` residue/compaction writes.
- **Scheduler/Night**: work-order scheduler binds machines; activation checks
  `headerCoversCrop` and `checkMachineConfigure`.
- **Persisted state**: field `tillage`/`residue`/`soil`; machine configuration; stand
  establishment factors.
- **Observation**: `get_field_status`, `get_machine_status`, alerts naming enabling tool.
- **Ledger/NAV**: input/repair/operating costs.
- **Invariants**: `assertStateInvariants`.

## Findings

- No sorghum-specific management defect.
