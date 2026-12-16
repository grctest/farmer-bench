# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | unremoved stone carried into harvest; weed escape into later crops |
| Engine | `soil-grading.ts#stoneQualityFactor`, `#stoneDamageProbability`; `crop-quality.ts#rotationWeedPressure`; `application-constraints.ts#crossFieldResistanceUplift` via a shared uncleaned machine; `harvest.ts` harvester stone damage. |
| Spread path | field -> harvested lot -> buyer; shared implement -> next field; seedbank -> next season. |
| Persistence | seedbank, stone, resistance persist. |
| Observation | alerts. |
| Recovery | pick/pass, clean implement. |
| Buyer/disposal gate | dockage/refusal. |
| Ledger/NAV | harvester repair + lot discount. |
| Exact source symbol | `soil-grading.ts#stoneQualityFactor` |
| Evidence class | source-verified |

**Verdict: PASS.** Neighbour/off-farm spread is explicitly out of scope.
