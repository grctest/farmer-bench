# Gate 8 — Valued and refused correctly

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Harvest/sale of crop from a stony field; machine resale |
| Handler | `stoneQualityFactor` (`soil-grading.ts:258`) via `soilGradingQualityFactor` (`:533`), harvest dockage (`crop-completion-harvest.ts:692`) |
| Engine mutation | lot grade/value reduced by stone load × crop sensitivity |
| Scheduler / Night caller | harvest completion |
| Persisted state | stored lot quality |
| Observation | `stoneBruiseRiskPct`, ceiling view |
| Recovery action | pick before harvest |
| Buyer / disposal gate | shared lot outlet grade gate |
| Ledger / NAV | crop sale from the same lot grade |
| Exact source symbol | `stoneQualityFactor`, `stoneDockageSensitivityForCrop` |
| Evidence class | source-verified |

The same persisted stone/grade truth is consumed at settlement; a caller cannot relabel grade (shared outlet gate ignores grade args). Machine resale uses `resaleValueAtCondition`.
