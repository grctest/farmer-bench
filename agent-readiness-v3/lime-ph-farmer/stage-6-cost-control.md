# Stage 6 — Cost control: lime, testing and application spend against yield gain

## Intended behavior

A pH manager spends on testing and lime only where the sufficiency gain pays for the amendment and its application (`lat.md/finance.md#Finance and capital#Ledger`, `lat.md/precision-agronomy.md#Precision agronomy#Soil testing`, `lat.md/precision-agronomy.md#Precision agronomy#Variable rate`). Costs must be settled to the ledger and the cash balance, and the yield response must be observable.

## What works now

- **Test costs settle.** `soil_test` posts `professional_fees` debit / `cash` credit and subtracts cash (`src/farmbench/tools/registry/field-work.ts:761-799`). Probe: $30 standard, $240 precision-grid, cash reduced accordingly.
- **Lime purchase and application settle.** `order_input` buys lime at catalog price ($35/t, `src/farmbench/catalog/data/products/soil_amendment.json:6-19`) via a priced purchase order with ETA; probe: 40 t cost 130,200¢ after the co-op discount. `applyLimeWorkOrder` posts `fertilizer` debit / `inventory` credit for the consumed lot value (`src/farmbench/engine/crop-operations.ts:360-379`), and the scheduler posts fuel/wear for the work order.
- **VRA lime writes an audit trail without cash.** `variable_rate_apply` records prescription lines and `zoneApplicationLogs[]` (`src/farmbench/tools/registry/observability.ts:609-735`); probe returned `mutated:true` and an `applicationLog` entry. This is genuine state mutation of the record seam, but see below.
- **Costs are visible.** `get_soil_report` reports `costCents` per test (`src/farmbench/tools/registry/observe.ts:852`), and the finance observation exposes payables and cash flow (`lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy`).

## What is broken / missing now

- **Yield gain from liming is zero.** With pH 6.5 → 6.545 both inside `[6,7]`, `phQualityFactor` stays 1 (stage 5), so there is no yield response to offset costs. Every dollar of test + lime + application is pure loss. This is LIME-1/LIME-5.
- **Measured seed-1 result (365 days, `advanceDriverDay`):** neglected run ended NAV 21,178,013¢ / cash 4,593,345¢; limed run (one standard test, 40 t lime, one 1 t/ac whole-field application) ended NAV 20,954,191¢ / cash 3,922,693¢ — **223,822¢ less NAV** and **670,652¢ less cash**. The limed run also ran 6 days longer because of its setup, so part of the cash delta is living cost, but there is no offsetting revenue in either case. Corrected pH is strictly loss-making. This is LIME-5.
- **"Applied" VRA lime consumes nothing and posts nothing.** The `variable_rate_apply` lime path writes status `applied` with unit `lb/ac` and kind `fertilizer` but no inventory draw, no ledger posting and no pH change (stage 3 / LIME-3). A naive agent could believe lime was applied at zero cost, which is both misleading and an exploit-shaped seam.
- **No cost/benefit tool.** Nothing in the public surface reports expected yield response to a lime rate; `limeRecommendationTonsPerAcre` is uncalled (LIME-4), and `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:17`) does not include a pH lever tied to a live tool path. The agent cannot compute ROI from published information.
- **Application binding is unreliable.** Passing `machine_id:'spreader-1'` produced `queuedReason:'UNKNOWN_ID'` yet the work order still settled; capacity/machine binding did not gate pH credit (stage 4 / LIME-9), so the cost model is not tied to real machinery requirements.

## Exact fixes

- Make the economics real before judging ROI: add an acidic opening so at least one lime application changes `phQualityFactor` (LIME-1), then re-run the 365-day comparison and publish the NAV delta as the acceptance test.
- Make `variable_rate_apply` lime branch consume inventory, post a ledger entry, and call `applyLime` (or refuse lime as a product with a `redirect: ['apply_lime']` code) so "applied" cannot be free (LIME-3).
- Add a `get_profit_levers`/observation entry for pH correction that names `soil_test`, `order_input` and `apply_lime` with their prerequisites, once the yield response is real.
- Enforce lime-spreader capability or scale pH credit when absent so application cost is coupled to a real machine (LIME-9).
