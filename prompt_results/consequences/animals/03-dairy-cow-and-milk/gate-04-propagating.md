# Gate 4 — Propagating

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Common tank | one herd's milk commingles in the bulk tank | `headWeightedTankTempC` (`dairy-operations.ts:352`), `bulkTankObservation` (`:372`) | source-verified |
| Worst-cow SCC | per-head authority when an individual table exists | `perHeadDairyAuthority` (`livestock-detail-tick.ts`, per `lat.md/livestock.md:23`) | committed-artifact |
| Mastitis → SCC | clinical case lifts herd SCC before components | `livestock-tick.ts:1035-1066, 1228-1235` | source-verified |
| Failed cooler | spoils every commingled lot | `nextTankTempC` (`dairy-operations.ts:205`), `TANK_TEMP_FULL_DUMP_C` (`:187`), `milkSpoilageShare` (`:579`) | source-verified |
| HPAI | added dairy pathogen + milk hold | `DAIRY_ADDED_PATHOGENS` (`livestock-disease.ts:28`), `applyDairyHpaiMilkHold` (`livestock-reportable.ts:164`) | source-verified |
| Downstream outlets | cull/calf carry same health truth | `livestockSaleGate` (`livestock-sale-gate.ts:405`) | source-verified |
| Crew/milkhouse capacity | chores carry crew hours/wages | `CARE_TASK_SPECS.milking` (`care.ts:136-143`) | source-verified |

## Verdict

Functional for commingled-tank propagation: one high-SCC or HPAI cow raises the shared lot's truth and the failed cooler spoils the whole tank. Shared crew capacity is a wage cost, not a hard throughput cap.
