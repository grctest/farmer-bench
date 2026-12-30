# Stage 4 — Sale guard

## Question

Does `lienSaleGuard` block `sell_spot` and every other outlet on a pledged lot
with an `enablingTool`, and does a forged release argument stay ineffective?

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **Works. The "memo-only" hypothesis is rejected.**

## What works

- `lienSaleGuard` (`src/farmbench/engine/lender.ts:912`) delegates to the single
  `lienSaleDecision` (`lender.ts:923`) and returns `allowed: false`,
  `code: 'SALE_REQUIRES_LIEN_RELEASE'`, `reason: 'lender is co-payee on
  pledged proceeds'` and `enablingTool: 'pay_off_lien'` (or `'release_lien'`
  once a payoff artifact exists).
- **`sell_spot` is hard-blocked before any cash or inventory mutation.** In
  `probe-collateral-loop.seed1.out`, selling a pledged lot returned
  `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'`;
  `cashMoved: false` and `lotQuantityMoved: false`.
- **Every grain sale outlet shares the gate:**
  - `sell_spot` — `src/farmbench/tools/registry/markets-tool-sell-spot.ts:213-245`
  - `sell_product` / `sell_forage` — `src/farmbench/tools/registry/markets.ts:1215`, `1473`
  - `sell_direct` — `src/farmbench/tools/registry/market-channels.ts:800,857`
  - `settle_elevator` — `src/farmbench/tools/registry/logistics.ts:1564`
  - `settle_negotiated_sale` / `sign_marketing_contract` delivery —
    `src/farmbench/engine/marketing-contracts.ts:1330`
  - limit-order Night fills — `src/farmbench/engine/market-system.ts:1742`
  - `deliver_to_coop` consumes through the same outlet guard
    (`lat.md/community-welfare.md:37`).
- `lienSaleStatusForLot` (`lender.ts:960`) is the shared query used by the lot
  badge (`observe-views.ts:1633`) and the settlement gates, so a refusal and a
  badge cannot disagree.
- **Forged release arguments are ineffective.** `probe-forged-release.seed1.out`
  passed `lienReleased: true`, `payoffReady: true`, `paid: true` and
  `hasLienPayoff: true` to `release_lien` and `sell_spot`. Both were rejected at
  the dispatcher schema with `VALIDATION_ERROR` ("must NOT have additional
  properties"); `stateHash`, cash and lot quantity were unchanged.
- `LIEN_LOCK_MODE = 'memo_only'` (`src/farmbench/engine/transaction-friction.ts:362`)
  has **no caller** in any sale path; it describes default-settlement memos, not
  the explicit pledge guard. The concern that the guard "reports but still
  settles" is false.

## What is broken or missing

- **Stale documentation.** `lat.md/engine-support.md:67` still claims "there is
  no pledge writer to distinguish pledged from unpledged grain, so no hard lock
  is applied", while `lat.md/finance.md:51` correctly states pledged collateral
  is refused at the tool layer. The engine-support sentence should be retired.
- `haul_load` and `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1019,1371`)
  do not check the lien on the lot they reserve/transport. They move no cash, so
  they are not a settlement leak, but an agent can haul pledged grain to an
  elevator and only discover the block at `settle_elevator`. This is a UX
  friction rather than a security hole.

## Fix

- Update `lat.md/engine-support.md:67` to drop the "no pledge writer" sentence.
- Add a read-only pre-flight note in `haul_load` / `schedule_delivery` when the
  selected lot is pledged and unreleased, returning the same
  `SALE_REQUIRES_LIEN_RELEASE` advisory without moving inventory, so the agent
  learns before hauling.

