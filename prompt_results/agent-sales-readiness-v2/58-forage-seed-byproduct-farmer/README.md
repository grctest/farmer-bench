# Forage-seed-byproduct farmer audit (prompt 58)

Narrow lens: hay priced by tested RFV while seed has no revenue path.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed*. Findings cite file/symbol pairs and live-caller chains.

## Verdict

**Works with findings.** `sell_forage` is a live tool, hay/silage lots are real inventory, RFV testing costs cash, resolves after a 3-day turnaround, revalues the lot and changes the settled price (clamped 0.6..1.2). Seed is deliberately buy-only: `byproductSaleGate` returns `NOT_SELLABLE` for seed with `enablingTool: order_input`. Byproducts have live outlets through the lot-sale gates. The main defect is an opportunity hint that advertises seed/byproduct sales through `sell_forage`, which cannot settle them.

Severity counts: **0 high, 1 medium, 3 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Storage | [stage-02-storage.md](stage-02-storage.md) |
| 3 RFV test | [stage-03-rfv-test.md](stage-03-rfv-test.md) |
| 4 Forage sale | [stage-04-forage-sale.md](stage-04-forage-sale.md) |
| 5 Seed path | [stage-05-seed-path.md](stage-05-seed-path.md) |
| 6 Byproduct path | [stage-06-byproduct-path.md](stage-06-byproduct-path.md) |
| 7 Settlement ticket | [stage-07-settlement-ticket.md](stage-07-settlement-ticket.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/marketing-channels.md`, `lat.md/crops.md#Forage enterprise`, `lat.md/catalog-domains.md`, `lat.md/livestock-systems.md` (forage test turnaround). Source roots: `src/farmbench/engine/forage.ts`, `forage-constants.ts`, `tools/registry/markets.ts` (`sell_forage`), `tools/registry-work-order-forage.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/input-market.ts`, `engine/diversified-enterprises.ts#byproductSaleGate`, `engine/profit-opportunities.ts`, `engine/observe*.ts`.
