# Stage 5 — Dystocia (`manage_livestock action=assist_birth`, calving aliases, Night calving)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional**. Claims **source-verified**.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=assist_birth` (also `parturition` / `calving` aliases in the husbandry handler table, lines 1593–1596). Advertised in `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts` lines 3597–3629). |
| Exact schema | Generated `manage_livestock` schema admits `method` (`jack|vet|section`), `operatorId`/`operator_id`, `skill` (echoed as ignored). `method` and operator aliases are in `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts`). |
| Registration / availability | Single `manage_livestock` registry entry (livestock domain, `M/A/E`, `available: livestock.length>0`, `prerequisite:'livestock'`). Dispatcher night mutation lock applies. `assist_birth` is a handler-table entry, not a separate tool. |
| Handler | `assistBirthLivestock` (`registry-livestock-husbandry.ts` lines 771–937): requires `breeding.status==='bred'` and `daysBred >= gestationDays - 7`; validates `method`; computes `dystociaRisk`; derives `operatorSkill` from `routineOperatorSkill(state, operatorId)` (caller `skill` echoed ignored); checks cash for the method fee; rolls a seeded loss for `jack` on non-routine presentations using `uniform(seed,'livestock',day,rngPhaseCoordinate(...),1)`; posts the vet fee; calls `recordHerdBirth`; appends exactly one `birth` or `death` movement; returns `OK` or `DYSTOCIA_LOSS`. |
| Engine mutation | `advanceGestation`/`advanceHerdGestation` consume pregnancy at term (`livestock-breeding.ts`); `dystociaAtCalving` (`livestock-husbandry.ts`) rolls the Night calving risk with a catalog birth-weight default; `dystociaRisk` (`livestock-ration.ts`) supplies sire/dam-side severity. `livestock-tick.ts#advanceHerdForTick` lines 783–790 (`advanceHerdGestation`), 1003–1022 (`dystociaAtCalving`), 1827–1897 (birth gain, `recordHerdBirth`, single movement row). |
| Scheduler / Night caller | `advanceHerdForTick` is the Night authority; `assist_birth` is the player-initiated same-tick alternative. Both call `recordHerdBirth` exactly once and stamp the colostrum reserve (`COLOSTRUM_LITRES_PER_CALF` per calf). |
| Persisted state & invariants | `breeding.status:'open'`, `daysBred:0`, `newbornHead`, `daysSinceBirth:0`, dam `healthPct` penalty, colostrum stamp, one `birth`/`death` movement; `invariants-livestock.ts` validates herd fields. |
| Observation / alert | `get_herd_status` publishes `damSideDystociaRisk` (CN-E resolved), `calvingDate`, `calvingDue`, `breeding.status`; `DYSTOCIA` notice published at `livestock-tick.ts` lines 1023–1035. |
| Ledger / NAV | Fee `ASSIST_FEES_CENTS.{jack,vet,section}` posted `veterinary` debit / `cash` credit with `finance.cashCents` recomputed from ledger (`registry-livestock-husbandry.ts` lines 868–876, 914–923). Calf loss removes one head via movement; value write-down follows the shared head/value path. |
| Exact source symbols | `registry-livestock-husbandry.ts#assistBirthLivestock`, `#parturitionLivestock`; `livestock-husbandry.ts#dystociaAtCalving`, `#damSideDystociaRisk`; `livestock-ration.ts#dystociaRisk`; `livestock-breeding.ts#advanceGestation`, `#advanceHerdGestation`; `livestock-tick.ts#advanceHerdForTick` lines 783, 1010, 1867; `livestock-nutrition.ts#recordHerdBirth`. |
| Evidence class | `source-verified` |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Assisted birth gated to last week of gestation | source-verified | `assistBirthLivestock` lines 786–800 | Confirmed |
| Method costs / operator skill / seeded losses | source-verified | lines 825–867; `uniform` on `livestock` stream | Confirmed |
| Automatic (Night) calving uses consistent risk | source-verified | `dystociaAtCalving` at `livestock-tick.ts` 1010–1022; dam-side risk published | Confirmed |
| Birth/death recorded once | source-verified | one `appendHerdMovement` per branch in both paths | Confirmed |
| Caller cannot forge skill or shorten gestation | source-verified | `skill` ignored; `daysBred` from persisted breeding | Confirmed |

## Stage verdict

Fully functional. No stage-specific finding.
