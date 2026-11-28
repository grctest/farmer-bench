# Stage 2 — Cheap establishment — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `order_input` | `engine/input-market.ts#placeInputOrder`, `#seedOrderDepositCents`, `#supplierOrderFill` | deposit, short-fill and next-morning delivery mechanics live | source-verified |
| Reachable | cheapest eligible seed | `catalog/data/products/seed.json` | `seed-cut_flowers` / `seed-sunflower_flowers` exist | committed-artifact |
| Executed | `plant_field` | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | work order, not silent helper planting | source-verified |
| Effective | direct-seed path | `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `engine/crop-completion.ts#applyCropWorkOrderCompletion` | direct-seed is a real path; plug path also exists (now-fixed HI-04) | source-verified |
| Settled | stand creation | `engine/flower-contract.ts#createFlowerCuttingState` | annual stand + cut plan | source-verified |

## Trace

- **Exposed / reachable:** both seed purchase and direct seeding are real; skipping plugs is supported, not a convenience.
- **Executed:** order deposit/fill and planting work-order settlement are source-verified.
- **Effective:** valid cut plan required; no runtime replay.
- **Settled / repeatable:** no runtime probe.

## Gaps / now-fixed

- **Now-fixed HI-04:** flower plugs are available (`TRANSPLANT_CROPS`); do not re-report.
- No flower-specific low-input seed preset (prices are provisional single SKUs).

## Verdict rationale

Direct seeding is a live path; "partially" reflects missing low-input preset and unprobed runtime.
