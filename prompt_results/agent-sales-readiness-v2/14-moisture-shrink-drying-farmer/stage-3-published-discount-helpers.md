# Stage 3 — Published discount helpers

The prompt suspects `moistureDiscountCents` has zero live callers. In current source it has callers, but only through `moistureSettlementPreview`, which is itself advisory: observation and quoted result data. The actual cash discount comes from `buyer.moistureDiscountCentsPerPoint` in the elevator buyer terms, so two moisture standards coexist and the published helper is not authoritative at sale.

## What works

- `moistureDiscountCents` (`src/farmbench/engine/harvest.ts:105-128`) is a validated helper: zero below 15.5% moisture, otherwise `round(price × excessPoints × 0.02)` with a safe-integer guard.
- Its live caller chain is `moistureSettlementPreview` (`src/farmbench/engine/harvest.ts:472-488`) → `src/farmbench/engine/observe-views.ts:349` (pre-sale observation) and `src/farmbench/tools/registry/logistics.ts:1161,1334-1340` (quoted result data). [[lat.md/crops#Yield and harvest]]
- A coherent wet-grain price exists on the live paths: `elevatorBuyerAlternatives` computes `discountCents = round(quantityBu × excessPoints × buyer.moistureDiscountCentsPerPoint)` (`src/farmbench/engine/elevator.ts:484-489`), and that buyer discount feeds `get_elevator_matrix`'s ticket (`logistics.ts:463-471`).

## What is broken or missing for an AI agent

- **F-02 — two standards.** The helper uses a flat 2%/point of price; the live buyer terms use a catalog `moistureDiscountCentsPerPoint`. They are numerically unrelated, so an agent applying the documented helper prices the lot differently from `sell_spot`/`settle_elevator`.
- **F-03 — advisory-only result.** `logistics.ts:1144-1180` computes shrink/drying/dockage and posts cash through `sellSpotLot`, but the `moisturePreview` value is only appended to the response (`:1334-1340`); it never touches the ledger.
- `DEFAULT_GRADE_DISCOUNT` for unknown grades and the helper's 15.5% standard are separate from the per-crop `safe_storage_moisture_pct` bands in the catalog, so "standard moisture" has two meanings.

## How to fix

- Make `moistureDiscountCents` accept the buyer's per-point rate (or delegate to `elevatorBuyerAlternatives`) and use it in the cash path so one formula prices wet grain.
- Remove the advisory duplicate from result data, or derive it from the same settled math and label it `settlementMoistureDiscountCents`.

## Evidence

Source-verified: `harvest.ts:105-128,472-488`; `observe-views.ts:349`; `logistics.ts:1161,1334-1340,1144-1180`; `elevator.ts:484-489`; `grain-handling.json:18-64`. Runtime probe unavailable (EIO), see folder README.
