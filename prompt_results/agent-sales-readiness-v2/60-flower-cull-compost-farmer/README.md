# Flower-cull-compost farmer audit (prompt 60)

Narrow lens: unmarketable flowers are a grade-routing and disposal boundary, not a cash mint.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed* and no observed ledger delta is claimed. Each stage names the probe that would be run, the fixed seed, and the source symbols inspected.

## Verdict

**Works with findings.** The cull boundary is mostly live and cash-honest: `GRADE_DISCOUNTS` already carries the florist ladder including `cull: 0.65`; unsound grades (including `cull`) are refused by `lotConsumptionBlock` at donation and sale outlets; refused flower lots get a real costed disposal (`disposeFlowerLot`, 25c/bunch) instead of standing credit; `settledLotPriceCents` refuses unsellable/unquoted lots to zero payable. What is missing is the compost/waste-duty half: `buildCompostPile` only accepts stored manure, `WASTE_DUTY_KINDS` has no flower-cull duty, and cull routing is representation-dependent (a stamped `cull` is blocked everywhere, including the dedicated cull channel).

Severity counts: **0 high, 3 medium, 2 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Grade routing | [stage-02-grade-routing.md](stage-02-grade-routing.md) |
| 3 No cash for cull | [stage-03-no-cash-for-cull.md](stage-03-no-cash-for-cull.md) |
| 4 Compost boundary | [stage-04-compost-boundary.md](stage-04-compost-boundary.md) |
| 5 Waste duty gate | [stage-05-waste-duty.md](stage-05-waste-duty.md) |
| 6 Donation boundary | [stage-06-donation-boundary.md](stage-06-donation-boundary.md) |
| 7 Catalog and tool wiring | [stage-07-catalog-tool-wiring.md](stage-07-catalog-tool-wiring.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/compliance-trade.md#Food safety`, `lat.md/community-welfare.md#Food-bank donation outlet`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/flowers.md`. Source roots: `src/farmbench/engine/grade-discounts.ts`, `market-sale-paths.ts`, `manure-storage.ts`, `waste-system.ts`, `food-safety.ts`, `community.ts`, `flower-enterprise.ts`, `flower-quality.ts`, `tools/registry/{market-channels,community,manure-storage}.ts`, `catalog/data/markets/markets.json`.
