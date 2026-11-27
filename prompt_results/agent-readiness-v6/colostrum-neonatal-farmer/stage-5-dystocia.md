# Stage 5: Dystocia — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`manage_livestock action=assist_birth`, calving/parturition aliases, method costs, operator skill, seeded losses and dam/calf outcomes.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Husbandry follow-up registration routes `assist_birth`/calving aliases | source-verified |
| Risk authority | `dystociaAtCalving` uses sire weight when present | source-verified |
| Dam-side fallback | Night tick uses `damSideDystociaRisk(herd)` when `sireBirthWeightKg` is absent | source-verified |
| Gestation | `advanceGestation`/`advanceHerdGestation` record live births once | source-verified |
| Cost | Assisted births post engine-derived veterinary fees via the treatment/ledger path | source-verified |
| Outcomes | Dam/calf losses are recorded as head changes and movement records | source-verified |
| Invariants | Birth/death dates and head counts are bounded | source-verified |
| Ledger / NAV | Single posting per assistance; head loss reaches NAV | source-verified |

## Positive path

A high dam-side-risk herd rolls a dystocia outcome at Night and an assisted birth records the outcome with one fee.

## Negative / guard path

A herd with no sire weight no longer silently skips dystocia; prior CN-A is **closed** in current source.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry
- src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving
- src/farmbench/engine/care.ts#damSideDystociaRisk
- src/farmbench/engine/livestock-breeding.ts#advanceGestation#advanceHerdGestation
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick

## Evidence labels

**source-verified** for all rows; prior CN-A lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
