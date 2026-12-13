# Stage 7 - Profit

Compare early, late, short, cancelled, and compliant orders through planting completion, harvest, crop sale gates, prepaid/inventory value, cash, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Order cost | Prepaid total at order time (unit price x fillable - discount, or saved-seed share) posted from cash to `prepaid_expenses` (`src/farmbench/engine/input-market.ts:900-930`). | source-verified |
| Delivery | Prepaid moves to inventory at the Morning pass; the lot value equals the paid amount (`:1080-1100`), so NAV is preserved across the move. | source-verified |
| Early vs late | Forward `deliveryDay` schedules a future delivery (same or earlier day rolls to next year, `:920-950`); lead time is 1/3/7 days by supplier delivery mode (`:703-710`). Early buys lock price and stock; late buys risk a stock-out or strike but avoid storage. | source-verified |
| Short fill | `PARTIAL_FILL` schedules only the filled quantity at the filled cost (`:1010-1015`); no refund is owed because only the fill is charged. | source-verified |
| Cancel | Refund `amount - seed restocking fee` and a supplier-standing dock (`:390-490`). | source-verified |
| Planting completion | Seed is consumed once at work-order binding; a queued order keeps its seed (`src/farmbench/tools/registry-work-order-planting.ts:1580-1610`). | source-verified |
| Harvest/sale | Standard crop settlement and sale chain; no seed-supply specific gate except the specialty identity gate (refuge/stewardship) which can forfeit a premium. | source-verified |
| Terminal 365-day state | No run executed. | not verified |

## Sketch (source-derived, not a run)

A seed order's prepaid value is conserved into inventory; the profit edge is timing (price shock 25% on 20% of orders, strike 15% on exposed suppliers) and avoiding the 50,000 c stewardship fine. With the fine repeatable, an unlucky retry loop can dwarf any procurement saving.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four arms: early order with forward delivery, day-of-need order, cancelled-and-reordered, and a saved-seed arm. Metrics: cash, prepaid, inventory, NAV, planted acres, harvest value, fines paid, supplier standing.
