# Stage 1 — Identity and isolation

**Verdict: partially functional.** Seed SKUs are identified and the isolation gate is live at the specialty outlet, but there is no path from a seed lot to a sold seed product.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `order_input` (seed lot), `plant_field`, `sign_specialty_contract`, `get_market_channels` | source-verified |
| Reachable | pass | seed purchase; specialty contract for an IP programme | source-verified |
| Executed | pass | `isApprovedSeedSku` (`specialty-contracts.ts:580`), `seedSkuGateMet` (617) called at planting (`registry-work-order-planting.ts:1258,2048`) and activation (`registry-work-order-activation.ts:671`) | source-verified |
| Effective | partial | SKU gate compares the lot product id with programme-approved SKUs; isolation distance (`IP_ISOLATION_REQUIRED_M` = 50) checked at settlement (`markets-specialty.ts:737-747`); no sale path sells the seed lot itself (SP-A) | source-verified |
| Observable | pass | isolation requirement published, gate result in refusals | source-verified |
| Settled/durable | partial | seed lots persist in inventory; the product they represent cannot be sold | source-verified |

## Trace

- Engine: `isApprovedSeedSku` (580), `seedSkuGateMet` (617), `IP_ISOLATION_REQUIRED_M` (301), `SAVED_TRAIT_SEED_FINE_CENTS` (378), `plantingBlocked` (381), `postStewardshipFine` (633).
- Seed lot writers: `src/farmbench/engine/input-market.ts` (`orderedSeedLot` at 855; `relicenseSeedLot` at 529) and the emergency replant path. No other writer.
- Specialty outlet: `src/farmbench/tools/registry/markets-specialty.ts` reads `seedLot` for provenance and checks isolation distance.
- Persisted state: inventory lot `seedLot {lotKey, traitLicensed, ...}`.
- Ledger/NAV: seed inventory is an asset.

## Notes

A seed crop and a commercial grain crop are distinct at planting (SKU gate), but the *output* remains a grain lot with seed provenance, not a seed SKU. The certified-seed product loop is missing.
