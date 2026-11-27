# Stage 6 — Ticket reconciliation

The ticket deducts shrink weight and drying cents from a computed net, but the amount actually paid is posted by a separate `sellSpotLot` call. The reconciliation is therefore possible but not guaranteed by construction; an `inspect` input that is supposed to reveal inspection defects is also untyped, so a string `"true"` silently skips the reveal.

## What works

- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:753-817`) sums `moisture_shrink`, `drying_charge`, `grade_discount`, `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect` and `queue_idle` into `netCents`, with whole-cent lines and no silent rounding.
- `settle_elevator` reveals defects through `inspectionDefectReveal` when `input['inspect'] === true` (`src/farmbench/tools/registry/logistics.ts:1034-1035`; helper at `src/farmbench/engine/elevator.ts:627`) and folds the dockage into the sale adjustment (`:1137-1142,1184-1200`). [[lat.md/marketing-channels#Elevator and freight]]
- The moisture deduction preview is echoed in the result (`logistics.ts:1334-1340`), and observation shows the corresponding `moistureDiscountCents` (`src/farmbench/engine/observe-views.ts:368`).

## What is broken or missing for an AI agent

- **F-06 — untyped `inspect`.** `toolArgSchema('inspect')` returns `{}` (`src/farmbench/tools/input-schema-fallbacks.ts:725-740`) despite the key being registered (`:323`), so `"true"` validates but fails the strict `=== true` check at `logistics.ts:1034`; the defect reveal never happens and no error explains why. [[lat.md/tool-domains#Schema fallbacks]]
- **F-03:** the ticket's `netCents` is not the posted cash; the two are computed independently, so reconciliation requires an agent to compare two numbers the engine never asserts equal.
- **F-02:** the echoed `moistureDiscountCents` uses the advisory helper formula, not the buyer per-point discount in the ticket.

## How to fix

- Type `inspect` as boolean in `BOOLEAN_TOOL_ARGS` and validate it at dispatch; reject non-boolean values with a clear error.
- Have the cash path post exactly `ticket.netCents` and derive the displayed moisture deduction from the same buyer terms used in the ticket.

## Evidence

Source-verified: `elevator.ts:627,753-817`; `logistics.ts:1034-1035,1137-1142,1184-1200,1334-1340`; `input-schema-fallbacks.ts:323,725-740`; `observe-views.ts:368`. Runtime probe unavailable (EIO), see folder README.
