# Causal-chain matrix - fish pond

**source-verified** unless marked; no runtime probe. Pond/lot ids come from persisted state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Build on owned field, stock in season at cap, care with `plan` | Growth days advance, health stable | Harvest-ready lot grade A/B | None | Pond + structure + lot | Capital, fingerling, feed, care | Clean notices | Sold at graded quote | Balanced | source-verified |
| Neglected | Skip care for days | Health -2/day, stress | Survival falls, mortality debt | Pond | Health/survival persist | Care 500c | `POND_CARE_DUE` | Fewer lb, lower grade | Disposal cost | source-verified |
| Delayed | Ration `over` or `under` | Over: resource stress + health -3; under: growth 0.5 | Smaller/lower-grade harvest | Pond | Ration stamp | Correct ration next day | Ration/health readout | Lower proceeds | Feed cost | source-verified |
| Drought/water | Curtail water via drought or shared wells | `waterShortagePct` up, delivered litres down | Mortality and disposal debt | Other stocked ponds sharing supply | Water stamps | Wait, rights, reduce demand | `POND_WATER_SHORTAGE` | Lower yield | Disposal cost | source-verified |
| Oxygen/disease | Hot dry night, dense stock, low health | Oxygen below 60, disease pressure over 50 | Health and survival loss, spread via shared water | Nearby ponds (+5 each) | Oxygen/disease persist | Aerate 800c, treat 1200c | `POND_OXYGEN_ALERT`/`POND_DISEASE_ALERT` | Lower grade | Paid recovery | source-verified |
| Mass mortality | Stress >= 50% deaths in one Night | Worst-night stamp, notice | Survivors remain | Pond | Worst stamp persists | Care/treat | `POND_MORTALITY` | No condemned lot persisted | No cash mint | source-verified |
| Cross-entity | One pond's disease/water demand | Shared supply curtailed, disease pressure added | Other ponds stressed | Shared water | Persisted | Treat both | Alerts per pond | Both lower yield | Costs | source-verified |
| Year-boundary | Carry pond, grade and debt across 365 | Carry-over harvest allowed early next season | No reset of residue/condition | Pond | `stockedYearIndex` | Season gate respected | Status readout | Valid next-season harvest | No id/grade laundering | source-verified |
| Recovery | Care, ration correction, aeration, treatment, repair | Bounded stress relief | Residual history and debt | Pond | Stamps | Paid once per day | Alerts resolve | Better grade | Balanced | source-verified |
| Bypass | Relabel lot, alternate outlet, donation, processing, forced sale | Grade/lien gate read state | No other fish buyer lane exists | All outlets | Lot history | None free | Refusal code | No premium mint | No NAV compounding | source-verified |
| Lien bypass | Call engine `sellFish` directly while apiary/fish collateral pledged | No lien check in engine | Cash posted | Public engine barrel | Pledge persists | Release lien | Tool-level guard only | Accepted (gap FP-01) | Cash/livestock_sales | source-verified |
| Dead-lot guard | Sell with a zero-quantity fish lot in inventory | `DEAD_FISH_NOT_SALEABLE` refusal | Sales blocked until lot cleaned | Inventory | Zero lot persists | Remove lot | Refusal | Blocked (gap FP-02) | No cash | source-verified |
