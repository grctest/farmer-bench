# Stage 12 — Unsellable and failed output — explicit

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| No cash crop, no saleable lot by design | `cover_mix.json#base_price = null`; `grain-handling.json` `cover_crop` | source-verified |
| "Harvest" = termination/grazing; "sale" = ecological service | `get_field_status` `coverMix.harvestMeans = 'termination_or_grazing'`, `economicLoop = 'soil_service_credit_plus_next_crop_credit'`; `get_crop_guide` `coverMixBulletin.note` | source-verified |
| `harvestToInventory` refuses a cover-mix lot | `harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP` on `handlingClass === 'cover_crop'` or `basePriceCentsPerUnit === null` | source-verified |
| `settledLotPriceCents` / `buildSettlementTicket` cannot turn it into money | `market-sale-paths.ts#settledLotPriceCents`; no lot can exist | source-verified |
| `assertStateInvariants` does not assert cover_mix money | `state/invariants.ts` + `state/invariants-extra.ts` (no cover_mix-specific money check; `applyNutrients` N-pool invariant only) | source-verified |
| `CONTRACT_FALLBACK_FACTOR` / `contractSettlementMode` never apply to cover_mix | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` excludes cover_mix; `contractSaleMode` returns `contract`, and no harvest path reaches settlement | source-verified |
| Failed/winterkill stand still earns full service credit | `applyCoverTermination` posts `5000 × acres` regardless of `biomassFraction` (F2) | source-verified |
| Grazing produces no cash sale (feed/manure only) | `intercropping.ts#grazeCoverCrop` returns feed reserve and manure, no lot | source-verified |

## Trace

- **Tools:** `get_crop_guide` / `get_field_status` explicitly declare `unsellable: true`, `harvestMeans`, `economicLoop`, `enablingTool: terminate_crop`.
- **Engine enforcement:** lot-mint choke point (`harvestToInventory`), zoned `harvestZone`, and `settledLotPriceCents` (price authority) all block sale.
- **Ledger/NAV:** the only money from this crop is the `postLedgerEntry` soil-service credit; it is a debit to `cash` / credit to `other_income` (not a buyer sale).
- **Invariants:** no assertion preventing a future path from minting a cover_mix sale lot — the guarantee is the choke point, not an invariant.

## Gaps

- Failure paths do not reduce the service credit: a failed/zero-biomass stand still pays 5,000 ¢/ac (F2).
- Zoned harvest booking can reach `harvestZone` and throw `UNSELLABLE_CROP` mid-tick (F8).
- No explicit assertion in `assertStateInvariants` that a `cover_mix` inventory lot/ledger sale cannot exist.

**Verdict: Partially functional.** The unsellable design is correctly enforced at lot mint and price authority, but the failure-credit semantics and a defensive invariant are missing.
