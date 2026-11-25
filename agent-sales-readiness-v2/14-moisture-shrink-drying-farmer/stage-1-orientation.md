# Stage 1 — Orientation

Before marketing a lot, the agent needs moisture, shrink/drying terms and the grade/mycotoxin outlook. The current observation layer publishes all of these on `saleableLots`, but one advertised input — `inspect` on `settle_elevator` — is untyped in the fallback schema, so a string `"true"` passes validation without triggering the defect reveal.

## What works

- `SaleableLotObservation` rows (`src/farmbench/engine/observe-views.ts:325-375`) expose `moisturePct`, `grade`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `wetHoldingLimitHours`, `moistureDiscountCents` and `projectedMoisturePct`, each with `enablingTool: 'sell_spot'`.
- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:440-505`) returns ranked buyer offers with `disposition`, `discountCents`, `dryingCents`, queue and transport effects plus a line-item `ticket`, so the agent can compare wet-grain terms before sale. [[lat.md/marketing-channels#Elevator and freight]]
- Catalog grain-handling profiles supply `elevator_drying_gate_pct`, `elevator_shrink_pct_per_moisture_point` and short-term holding bands (`src/farmbench/catalog/data/grain-handling.json:18-20,40-42,62-64`). [[lat.md/catalog-domains#Products, markets, and finance]]

## What is broken or missing for an AI agent

- **F-06 — `inspect` is untyped.** `inspect` is in `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:323`) but `toolArgSchema` returns `{}` for it (`:725-740`), so the generated schema accepts a string; `settle_elevator` only reveals defects when `input['inspect'] === true` (`src/farmbench/tools/registry/logistics.ts:1034-1035`). A caller sending `"true"` silently skips inspection. [[lat.md/tool-domains#Schema fallbacks]]
- The moisture deduction shown pre-sale (`moistureDiscountCents`) is from the advisory helper, not the buyer per-point formula that actually prices the load (F-02), so the orientation number can disagree with the ticket.

## How to fix

- Add `inspect` to `BOOLEAN_TOOL_ARGS` in `input-schema-fallbacks.ts` so `"true"` is rejected by schema validation, and coerce/validate boolean inspect at the handler.
- Make the pre-sale `moistureDiscountCents` come from the same buyer-term formula used in settlement, and expose `shrinkPct`/`dryingFeeCents` estimates on `saleableLots`.

## Evidence

Source-verified: `observe-views.ts:325-375`; `logistics.ts:440-505,1034-1035`; `input-schema-fallbacks.ts:323,725-740`; `grain-handling.json:18-64`. Runtime probe unavailable (EIO), see folder README.
