# Stage 3: Minerals — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units, Night balancing and real correction of flags.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `minerals`/`mineral`/`mineral_supplement`/`deficiencies` follow-up aliases | source-verified |
| State-derived flags | `deficienciesFollowup` calls `deriveMineralDeficiencies(herd)` and echoes caller flags as `ignoredArgs` | source-verified |
| Lot gate | `mineral-mix` and `sheep-mineral` are the accepted product ids | source-verified |
| Dose math | `mineralBalancingDose` and `applyMineralTick` consume inventory and clear flags | source-verified |
| Report | `mineralStatus`/`mineralBalanceReport` publish corrected state | source-verified |
| Ledger | Supplement paths post cash where priced | source-verified |
| Guard paths | Unknown product/lot and non-positive quantity are rejected | source-verified |
| Invariants | Livestock invariants bound health/mineral state | source-verified |

## Positive path

A diagnosed deficiency is derived from state, a supplement lot is consumed and the Night tick clears the flag.

## Negative / guard path

A caller cannot assert a deficiency on a healthy herd; prior CN-B (caller-invented flags) is **closed**.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup#deficienciesFollowup#manageLivestockFollowups
- src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose#applyMineralTick#deriveMineralDeficiencies

## Evidence labels

**source-verified** for all rows; prior CN-B lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
