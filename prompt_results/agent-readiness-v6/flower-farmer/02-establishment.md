# Stage 2 — Establishment

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `order_input` seed/plugs; `raise_transplants`/`plant_transplants`; `plant_field` | `plant_field` required groups incl. seed units (`registry.ts:282-286`) | Products `seed-cut_flowers` 8¢/seed, `seed-sunflower_flowers` 12¢/seed, plugs 45¢/60¢ per cell (`catalog/data/products/seed.json:246-308`) | `get_input_market` quotes (108) | Deposit/fill in input-market (stage 3 of method trace below) | source-verified | Pass |
| Reachable | Planting windows: cut_flowers Apr 1–May 20, sunflower_flowers May 1–Jun 15 (`catalog/data/crops/*.json`) | Work-order creation (`registry-work-order-planting.ts#createPlantingWorkOrder` per prompt mapping; completion verified below) | `applyCropWorkOrderCompletion` planting branch creates stand via `createCropStand` (`crop-completion.ts:1065-1127`) | Stand published in field status | Seed inventory consumed at completion (seedLot seam, `crop-completion.ts:831` area) | source-verified (planting completion read directly) | Pass |
| Executed | — | — | Flower branch: `expectedCutsPerYear` from `crop.cutting`, `yieldPotentialPerAcre = annual/expectedCuts` (`1057-1063`), `createFlowerCuttingState` with catalog windows (`1101-1110`, rejects empty/≤0 in `flower-contract.ts:162-185`), `yieldUnit` from ceiling unit split ⇒ `bunch` (`1097-1100`) | `flowerCutting` in field status | Annual valuation (not perennial) for flowers (`1111-1126`) | source-verified | Pass |
| Effective | Seed rates 45,000 seeds/ac (cut) / 18,000 (sunflower) (`seed.json` notes; crop JSON planting) | Population bands 30–80k / 12–35k (`seed-populations.ts:168-177`); `seedRateSeedsPerAcre:203-216` | Transplants: both flower crops in `TRANSPLANT_CROPS` (28d/35d, bonus 2–2.5%) (`transplants.ts:50-65`) — HI-04 resolved | — | Plug/seed costs post via input orders | source-verified | Pass |
| Settled/durable | — | — | Stand persists; invariant requires flower stand ⇒ cut ledger (`invariants.ts:1042-1078`) | — | Establishment cost 0 in valuation for annual flowers (`1125`) | source-verified | Pass |

## Trace

`order_input` → delivery (next-morning per tool-catalog) → `plant_field`/transplant work order → scheduler completion → `createCropStand` + `createFlowerCuttingState` → stand at `planted`, GDD 0. Direct seeding and plugs are both real paths; plugs buy only a 2–2.5% establishment bonus (`transplants.ts:56,64`), so skipping plugs is modeled, not cosmetic.

Findings: none blocking in this stage.
