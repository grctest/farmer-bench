# Gate 2 — Immediate and stateful

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Trigger | Skip milking, udder hygiene, cooler, dry-off | `livestock-tick.ts:997-1075` | source-verified |
| Missed sessions | up to 3, from persisted last-milking ordinal | `livestock-tick.ts:1018-1033` | source-verified |
| Yield factor | `1 - missed*0.15` | `missedMilkingFactor` (`dairy-operations.ts:167`) | source-verified |
| SCC | decays ×0.75 when no mastitis; uplifted by mastitis | `livestock-tick.ts:1020`, `mastitisSccUplift` (`dairy-operations.ts:851`) | source-verified |
| Mastitis | added cases from missed-milking/bedding risk draws | `livestock-tick.ts:1035-1066` | source-verified |
| Tank temp | passive leak + failure rise − cooler removal | `nextTankTempC` (`dairy-operations.ts:205-246`) | source-verified |
| Persisted | `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`, milk components | `livestock-tick.ts:1766-1777` | source-verified |

## Verdict

Stateful. The first effect lands on persisted SCC/mastitis/missed/tank fields, not a caller label; `headWeightedTankTempC` is the temperature authority for the sale readout.
