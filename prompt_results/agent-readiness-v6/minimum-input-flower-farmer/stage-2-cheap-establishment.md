# Stage 2 — Cheap establishment (lowest-cost seed, direct seeding)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `order_input`, `plant_field` registered | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` |
| Reachable | Pass | flower ids are catalog crops | `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Executed | Pass | order deposits then fills; planting via work order | `src/farmbench/engine/input-market.ts#placeInputOrder`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` |
| Effective | Pass | seed rate for flower crops | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:168-176` |
| Observable/recoverable | Pass | short-fill and deposit disclosed | `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `#supplierOrderFill` |
| Settled/durable | Pass | cash debit on order, inventory credit on delivery | `src/farmbench/engine/input-market.ts` |
| Repeatable/economical | Not verifiable | seed cost is estimate/low | `seed-populations.ts` |

## Trace
- **Tool/schema:** `order_input` crop/qty; `plant_field` crop/acres.
- **Registration/availability:** no flower-specific cheap-seed preset; the generic market is used.
- **Handler:** `placeInputOrder`; planting order completion.
- **Engine mutation:** seed inventory, then stand creation via `createCropStand`.
- **Scheduler/Night caller:** next-morning delivery; planting work order.
- **Persisted state/invariants:** seed inventory, stand `flowerCutting`.
- **Observation/alert:** deposit and short-fill fields.
- **Ledger/NAV:** cash debit then inventory.
- **Source symbol:** `src/farmbench/engine/input-market.ts#placeInputOrder`.

## Stage verdict
**Partially functional.** Direct seeding is a real path (no plug requirement; `TRANSPLANT_CROPS` is optional, not mandatory), but there is no "cheapest flower seed" ranking specific to the persona and the economics are unprobed.
