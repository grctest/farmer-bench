# Stage 5 — Dystocia

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `manage_livestock action=assist_birth` (calving/parturition aliases) apply method costs, operator skill and seeded losses with consistent risk for assisted and automatic calving?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock action=assist_birth`, `call_vet`, `get_herd_status` (dystocia risk read) |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` (risk at lines 577 and 802) |
| Engine | `src/farmbench/engine/livestock-ration.ts#dystociaRisk` (line 594), `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` (line 624, read at line 641), `src/farmbench/engine/livestock-breeding.ts#advanceGestation` (line 69) and `#advanceHerdGestation` (line 240) |
| Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1011 calls `dystociaAtCalving` for automatic calving |
| Read | `src/farmbench/tools/registry/foundation.ts#herdStatus` publishes `dystociaRisk` from `damSideDystociaRisk(herd)` plus the sire-weight warning
| Persisted state | breeding state, calf outcomes, dam health, head/value
| Observation/alert | dystocia risk block with missing-sire-weight warning
| Ledger/NAV | assisted births post method/vet costs from the freshly posted ledger; calf losses write off value
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (same risk function on tool and tick paths); Observable pass; Settled pass; Repeatable pass.
