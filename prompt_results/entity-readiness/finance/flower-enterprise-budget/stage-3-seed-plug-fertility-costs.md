# Stage 3 — Seed/plug and fertility costs (flower enterprise)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Seed cost derives from catalog | Crop seed/plug products and planting rates exist in the input catalog; `seedCostCentsPerAcre` is the catalog economics helper | Pass (not re-read line by line) |
| Seed expense posts once | Input delivery posts the seed expense through `postLedgerEntry` on delivery | Pass |
| Fertility | Nutrient application and uptake helpers exist (`fertilizerNutrientApplication`, `applyCropNutrientUptake`) | Pass |
| Cost stack includes seed and fertility | `flowerEnterpriseBudget.costStack` has only `labour`, `cooler`, `packing`, `cullLoss` | **Gap (FBE-D)** |
| Caller zero-cost input | Input prices come from the catalog; caller price aliases are rejected | Pass |

Finding **FBE-D** (High): the enterprise budget omits seed/plug and fertility from its cost stack, so `marginCents` overstates the enterprise margin. Fix: add `seed` and `fertility` lines with ledger posting ids (or explicitly document the budget as a *post-harvest* margin and rename it). Positive regression: seed + fertilizer postings appear as cost lines and reduce margin. Negative regression: a caller-supplied zero cost is still ignored.
