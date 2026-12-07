# Gate 8 — Valued and refused correctly

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Single milk outlet gate | grade, SCC, dump, lot block derived once | `milkOutletBlock` (`dairy-operations.ts:768-848`) | source-verified |
| SCC settlement | multiplier and rejection | `milkSettlementMultiplier` (`:1089`), `MILK_SCC_THRESHOLDS` (`:1029`) | source-verified |
| Grade | from fat/protein/SCC | `milkGrade` (`:614`), `deriveMilkComponents` (`:1047`) | source-verified |
| Dump refusal | warm tank refuses at full dump | `tankDumpShare` (`:499`), `TANK_TEMP_FULL_DUMP_C` (`:187`) | source-verified |
| HPAI hold | product outlet returns `MILK_HOLD` before penalty | `registry-livestock-sales.ts:344-360`, `milkHoldStatus` (`livestock-reportable.ts:176`) | source-verified |
| Lot hold | quarantined/unsafe lot refused | `lotConsumptionBlock` (`food-safety.ts:816`), `LotWithdrawalProbe` (`:131`) | source-verified |
| Caller labels | ignored/echoed; may only lower a grade | `ignoredArgs` (`dairy-operations.ts:790-797`) | source-verified |
| Live cull outlet | same health gate | `livestockSaleGate` (`livestock-sale-gate.ts:405`) | source-verified |
| Settlement | milk value and dumped loss | `milkSettlementValueCents` (`:1151`), `dumpedMilkLossCents` (`:1168`) | source-verified |

## Verdict

Functional. Every milk outlet consumes the same persisted SCC/grade/temperature/hold truth; a caller grade cannot upgrade warm or held milk, and a held herd is refused at the product outlet with `MILK_HOLD`.
