# 5 Health & shearing — Partially functional (source-verified); F12-02 residual Medium

| Path | Evidence |
|---|---|
| `husbandry_task vaccinate` | animal-care.ts handler → `vaccinateHerd` (livestock-disease; 30d min interval, coverage/dose, cold-chain in disease layer per lat) |
| `manage_livestock treat` + withdrawal | `recordTreatment` + `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` (livestock-health) gate sales (stage 7) |
| `fec_test`/`drench`/`programme_status` (direct) | `handleParasiteActions` (registry-livestock-parasites.ts:26) via manageLivestockHusbandry layer order (husbandry.ts:89); FEC efficacy `drenchEfficacy` lat: 0.95 FEC-targeted rotated, 0.45 blind repeat, FEC_VALID_DAYS=60 |
| `manage_herd_work weigh/drench` | runWeighSession/runDrenchDecision (herd-work.ts:329,448); species-baseline weights via calibrated baselines |
| `shear_wool` tool (crop-animal-expansion.ts:446) | `animal-enterprises.ts:shearWool:268`: sheep only, annual gate `woolLastShearYearIndex`→ALREADY_SHEARED, qty=round(head×3.5kg/KG_PER_LB) integer lb, grade woolGradeForHerd, lot `WOOL-<year>-<herdId>`, **recordCareTask('shear') stamps care.lastShearYear/Day (care.ts:573)** ⇒ `shearReliefActive` (livestock-husbandry.ts:1823) works on this path |
| `husbandry_task shear` (animal-care.ts:577) | shared annual gate + same lot id, qty=shearingYield floor(head)×8lb (livestock-husbandry.ts:1839) — **does NOT call recordCareTask('shear')**; sets only woolLastShearYearIndex + productUnits ⇒ shearReliefActive false on this path. **F12-02 residual** |
| Double-clip | both paths check/set woolLastShearYearIndex and mint same lot id — second path same year refused (ALREADY_SHEARED / skipped branch); no duplicate wool traced |

Yield divergence: 3.5kg/head≈7.72lb rounded vs 8lb/head floor — both
positive integers, ≤1.04× difference, Low (folded into F12-02 fix: unify via
shearWool).

Disposal: DISPOSAL_COMPOUND_DEADLINE_DAYS=2 (livestock-husbandry.ts:1542)
verified live in compounding preview (:1617).
