# Stage 6 — Marketing

Intent: direct/CSA/food-hub sales and specialty contracts pay a premium for constraints; forward contracts lock price and collections settle receivables ([marketing-channels](../../lat.md/marketing-channels.md), [events-markets](../../lat.md/events-markets.md), [compliance-trade](../../lat.md/compliance-trade.md), [enterprise-economics](../../lat.md/enterprise-economics.md) — Chains and sale paths).

## What works now (verified, seed 1)

- **Finished goods sell for real cash through two public tools (v1 F-01 FIXED).**
  - `sell_product` detects any `processed_*` id via `finishedGoodPriceCentsPerKg` (`src/farmbench/tools/registry/markets.ts:950`, helper at `src/farmbench/engine/value-added-processing.ts:96-104`) and calls `sellFinishedGoodLot` (`markets.ts:91-147`): finds a positive-quantity lot, rejects spoiled batches (`EXPIRED_PRODUCT`, `:118-121`), settles through `sellSpotLot` at the engine price, and returns `ignoredArgs` for caller price marks (`:965-979`).
  - `sell_direct` accepts `processed_*` on any direct channel (`src/farmbench/tools/registry/market-channels.ts:216, 252-268`), computes `basePrice = finishedPrice ?? market...` (`:493-500`), applies channel premium/standing/certification and packing labour, and settles via `sellSpotLot` (`:516-544`). Probe: `sell_direct {channel:'direct_local', crop:'processed_cheese', quantity:10.98, priceCents:999999999, priceCentsPerKg:999999999}` → `OK`, `priceCentsPerUnit:8500` (engine price), `revenueCents:93330`, `ignoredArgs:['priceCents','priceCentsPerKg']`, cash `+93,330c`, lot quantity `→ 0`.
- **Grade/settled value reaches cash (Wave B).** `src/farmbench/engine/market-sale-paths.ts` resolves a lot's settled value (`valueCents`, `valueCentsPerUnit`, `settledValueFactor`, quality index) via `settledLotPriceCents` (`:104-172`) and applies the extended `GRADE_DISCOUNTS` table covering emitted grades (`:21-36`). Probe: `settle_specialty_contract {lotId:'PROBE-GRADE', quantity:100, valueCents:2,000,000, passedSpec:true}` → `OK`, `payableCents:2,000,000`, cash `+2,000,000c`; caller price marks are ignored.
- **Specialty IP premium now posts to cash (partial F-05 fix).** `src/farmbench/tools/registry/markets-specialty.ts:249-257` computes `ipSettlementCents` and sets `ipPayableCents = Math.max(amount, ipSettlementCents)`, which is what `postSpecialtySettlement` posts (`:364-387, 444-479`). Malting barley pays an in-spec premium or a feed fallback (`:282-363`); caller price marks are ignored (`ignoredArgs`).
- **Forward/CSA mechanics work for catalog crops.** `sign_marketing_contract` (`markets.ts:781+`) is engine-priced with `FORWARD_PREMIUM_BPS` applied in `forwardOfferPriceCents` (`src/farmbench/engine/marketing-contracts.ts:28,143-150`). `settleDueCollections` is reached in the night marketing pass (`src/farmbench/engine/market-system.ts`), so deferred-pay and buyer-default receivables collect automatically; shortfall/min-price terms are priced in the same module (`marketing-contracts.ts:29-33`).
- `settle_specialty_contract` consumes a real lot (`markets-specialty.ts:146-168, 337-372`) and records a processor delivery-slot reservation/walk-in (`:409-515`).

## What is broken or missing now

### Specialty cleanout / off-type / refuge gates remain cosmetic (residual F-05, High)

In `markets-specialty.ts`, `cleanoutMet` and `offTypeMet` are computed from **caller-supplied** `cleanoutHoursLogged`, `cleanoutHoursRequired`, and `offTypePct` (`:258-264`) and are returned in `data` but never gate the payable. `ipSettlementCents` pays on a **caller-supplied** `passedSpec` boolean (`:249-254`). `refugeComplianceMet` is still used only by seed-order checks (`src/farmbench/engine/input-market.ts:298`), never at settlement; `failedLotPriceCents`/`FAILED_LOT_DISCOUNT_CENTS_PER_BU` remain confined to `src/farmbench/engine/specialty-contracts.ts:106-152`. A competent agent can self-declare compliance and collect the premium.

### `place_limit_order` is a notice-only no-op that still returns `OK` (residual F-06, Medium)

`src/farmbench/tools/registry/markets.ts:753-777` now says "fills are NOT simulated" and returns `{status:'resting', fillSimulated:false, cashEffectCents:0}`, but the code is still `OK`. An agent reading a green result may wait for a fill that never comes. No `NOT_SIMULATED` code is registered in `src/farmbench/tools/tool-codes.ts`.

### `send_to_processing` misleads an agent seeking finished-good processing (F-12, Low)

`src/farmbench/tools/registry/markets.ts:1263-1268` is still a livestock-carcass receivable tool (species + head count; 14-day cash collection). Its description now clarifies "Send livestock to processing", but the bare name invites the wrong call; the finished-good path is `sell_direct`/`sell_product`.

### Compliance gates do not cover processed goods (F-10, Medium)

`residueTestRequired` covers raw animal products only (`src/farmbench/engine/food-safety.ts:14-24`); `LIFECYCLE_CHAINS` has no processing chain (`src/farmbench/engine/lifecycle-chains.ts:101-308,318`); cleanout/refuge/IP duties are therefore not auditable for this enterprise.

## Exact fixes

1. In `markets-specialty.ts#settle_specialty_contract`, derive cleanout/off-type/refuge from state (use `cleanoutHoursRequired` from equipment/bins and `refugeComplianceMet` from the signed programme), pay `ipSettlementCents` only when all gates pass, otherwise pay `failedLotPriceCents` and downgrade grade; refuse settlement when a programme's refuge requirement is unmet. Stop accepting caller `passedSpec`/`cleanoutHoursRequired` for gating.
2. Change `place_limit_order` (`markets.ts:767-776`) to return `NOT_SIMULATED` (register in `tool-codes.ts`) or implement a real fill seam in `src/farmbench/engine/market-system.ts` that rests a limit against the daily price path and calls `sellSpotLot` when crossed.
3. Rename `send_to_processing` to `send_livestock_to_processing` with a migration alias (via `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts`) and point its description at `sell_direct`/`sell_product` for finished goods.
4. Add a `value_added` chain with cleanout/label/traceability duties and include `processed_*` ids in residue-test selection (stage 2 / F-10).

See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-05, F-06, F-10, F-12.
