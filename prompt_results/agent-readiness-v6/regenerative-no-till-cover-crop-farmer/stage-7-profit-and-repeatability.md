# Stage 7 — Profit and repeatability

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed); economy **not established** |

## Scope

Reconcile cover seed, amendment, field-work, storage, and sale costs; test a second cover cycle or equivalent season path and year-boundary persistence of multi-year amendments. Separate technical support from economic viability.

## Verdict for this stage

**Technical support: partial (source-verified).** All costs and proceeds post to double-entry ledger accounts (`seed`, `fertilizer`, `crop_protection`, `labor`/`repairs`/`fuel`, `storage`, `crop_sales`, `other_income`), and financial reports can read them. However the plan-variance readout is incomplete (F22-01), the graze-then-terminate credit is overstated (F22-B), and a repeat year can hit the lifetime amendment cap (F22-04) while `latestCropPlan` can misreport the plan (F22-05).

**Economic result: not established.** No fixed-seed 365-day runtime run was performed, and source arithmetic cannot establish that this persona turns a profit on seed 1. Generic reference-year profitability is not evidence for this narrower enterprize.

## Cost and settlement map

| Cost / income | Ledger account | Trigger & source | Evidence |
|---|---|---|---|
| Companion cover seed | `seed` debit / `cash` credit | `plantIntercrop` (`intercropping.ts:157`) at `acres × profile.seedCostCentsPerAcre`; direct, no delivery. | source-verified |
| Whole-field cover seed | `seed`/input expense when ordered via `order_input`; seed consumed by `runScheduler` | `seed-cover_mix` catalog product (95 c/lb); `order_input` → next-morning delivery → planting seed settlement. | source-verified |
| Amendments | `fertilizer` debit / `cash` (or `inventory`) credit | `applySoilAmendment` (`soil-amendments.ts:222`) at catalog `amount_cents`/acre (or inventory lot value) + 900 c/ac over-application penalty. | source-verified |
| Cash-crop seed / fertilizer / spray | `seed`/`fertilizer`/`crop_protection` (purchase at order; expense at settlement) | `order_input` + `runScheduler` seed settlement; `applyFertilizerWorkOrder`; `applySprayWorkOrder`. | source-verified |
| Field work | `fuel`, `repairs`, `labor`/contractor (depending on operation) | `runScheduler` fuel & wear; `applyFieldOperationCompletion` repairs; crop-plan variance currently sees none of these (F22-01). | source-verified |
| Storage / drying | storage handling, drying fee, fuel | `manage_storage` / elevator drying at settlement (`drying.ts`, `markets-tool-sell-spot.ts:496-520`). | source-verified |
| Sale | `cash`/`crop_sales` (or `cash`/`inventory` on immediate sale path) | `sellSpotLot` (`src/farmbench/engine/markets.ts`) at the engine spot quote; caller prices ignored/echoed. | source-verified |
| Soil-service credit | `cash` debit / `other_income` credit | Whole-field `cover_mix` termination: 5,000 c/ac once per field-year (`crop-operations.ts:1577-1620`); summed in `soilServiceCreditCents` and disclosed in the score (`scoring.ts:1275,1465`). | source-verified |

## Year-boundary persistence

- **Multi-year amendments:** each record carries authored `durationDays` (biochar 730 d) and computed `untilYearIndex = floor((yearIndex×365 + day + durationDays − 1)/365)` (`soil-amendments.ts`), so a biochar applied on day 300 survives into `yearIndex` 1–2 while the invariants' capped `untilDay ≤ 730` stamp remains. `isActiveAmendment` uses `applied + durationDays` (authored span), not the capped stamp. `get_amendment_status` returns records verbatim. **Source-verified.**
- **Second cover cycle:** `terminateIntercrop` stamps `terminatedYearIndex`; `plantIntercrop` permits re-planting only once `terminatedYearIndex !== undefined` and creates a fresh `intercrop` with a new planting year (resets age). Within the 365-day horizon this permits an autumn cover cycle after a spring cash crop; across a year boundary the new cycle starts at the new year's day. **Source-verified** (no duplicate-N guard on `terminateIntercrop` other than the single-use termination; see F22-B).
- **Plan durability:** plans persist in `extendedSystems.cropPlans`, but `latestCropPlan` does not filter by year (F22-05), and the 50-plan cap is shared across years.
- **Amendment repeatability:** `MAX_AMENDMENTS_PER_FIELD = 6` is checked against the total retained list, not the active set, and expired records are never pruned (F22-04).

## Technical vs. economic separation

- **Technical support:** a correct agent can walk orientation → `set_tillage_system('no_till')` → `record_crop_plan` → `order_input` → `plant_field` + `plant_intercrop` → `apply_soil_amendment` → `scout_field`/`fertilise_field`/`irrigate_field` → `terminate_intercrop`/`terminate_crop` → `harvest_field` → `sell_spot`. Every public tool and its engine mutation exists and is reachable in source. The residual defects are observability/accounting and repeatability rather than a broken main path.
- **Economic viability:** not established. Cover seed, amendment and field-work costs are real; cover returns are an N credit, residue/erosion benefit and (for whole-field `cover_mix`) a 5,000 c/ac soil-service credit. Whether that beats the opportunity cost of the companion competition (0.93–0.97 for those first 60 days), cash outlay and yield drag on a seed-1 365-day run requires a fixed-seed dispatcher probe that was not run. No profitability conclusion is drawn.

## Regression scenarios

- Positive: after a complete season, `get_balance_sheet`/`get_cash_flow_statement` reconcile `seed`, `fertilizer`, `fuel`, `repairs`, `storage` and `crop_sales` to the posted cash; apply biochar on day 300 and verify `get_amendment_status` still lists it after phase/day advance into the next year.
- Negative: once six amendment records exist on `F-001` — including expired ones — `apply_soil_amendment` returns `RECORD_CAP_EXCEEDED` and no cash is posted (F22-04); after a year-boundary replan, `get_field_budget` must return the new year's plan (F22-05).
