# Findings and fixes - 21 wool / fish / carcass grading

Ranked Critical / High / Medium / Low. None are Critical or High: every named grade seam has
a live caller and the settlement path is a real ledger posting.

## F21-1 - Wool price authority is split between lot value and catalog price

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/animal-enterprises.ts:31` (`WOOL_CENTS_PER_LB`),
  `src/farmbench/engine/animal-enterprises.ts:285-289`,
  `src/farmbench/tools/registry/animal-care.ts:633-638`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109`, `:1403`
- **Why it matters:** `WOOL_CENTS_PER_LB` stamps the wool lot's book value at shearing, but the
  wool cash payment is derived from the catalog `base_price`, not from that lot value. If the
  catalog wool price differs from 113 c/lb, the documented rate never governs cash and the
  agent sees a NAV/cash divergence it cannot explain. Grade still reaches cash via the lot
  quality multiplier.
- **Fix:** either price the wool sale from the lot's settled `valueCents` (as fish does with
  `settledLotPriceCents`), or load the catalog wool row from the same constant and assert
  equality at bundle assembly.
- **Positive regression:** wool lot sheared with grade A settles at the same cents/lb the lot
  was valued at (revenue == book value x quantity when no market move).
- **Negative regression:** a catalog wool price deliberately set 10% away from 113 must fail
  catalog load (or change the settlement) rather than silently diverge from the lot value.

## F21-2 - Processor acceptance price multiplier is dropped at the markets outlet

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/livestock-processing.ts:1014-1016` (produces
  `priceMultiplier`), `src/farmbench/tools/registry/markets.ts:1636-1648` (only `accepted` and
  `reasons` consumed), `src/farmbench/tools/registry/markets.ts:1712-1727` (payout).
  Contrast `src/farmbench/tools/livestock/registry-livestock-depth.ts:765` which does consume it.
- **Why it matters:** the weight penalty and the acceptance-level welfare factor are computed
  and discarded at the main processor outlet. An under/over-weight load is accepted but not
  docked through this seam (transport welfare is applied separately), so the published
  acceptance price is misleading.
- **Fix:** multiply `settledPayoutCents` by `deliveryAcceptance.priceMultiplier`, or remove the
  field from the result if the transport path is intended to be the only price authority, and
  document that choice.
- **Positive regression:** an over-weight accepted load pays less than an in-range load with
  identical welfare and head.
- **Negative regression:** a load inside the weight band has `priceMultiplier` applied exactly
  once (payout equals base x welfare x standing, no double dock).

## F21-3 - Fish grade uses a separate multiplier table

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/animal-enterprises.ts:1367`, `:1627`
  (`FISH_GRADE_MULTIPLIER`) vs `src/farmbench/engine/market-sale-paths.ts:725`
  (`GRADE_MULTIPLIERS`).
- **Why it matters:** docs/prompt describe one shared grade table. Two tables can drift so the
  same letter grade prices differently between fish and other animal products.
- **Fix:** document the intentional split in `lat.md`, or derive the fish table from the
  canonical grade discounts with an explicit fish-specific adjustment.
- **Positive regression:** a fish lot graded `A` prices at the documented neutral-or-better multiplier.
- **Negative regression:** an unknown fish grade falls back to neutral (1), never above the clamp.

## F21-4 - No dressing-yield or wool-grade readout before sale

- **Severity:** Low
- **Evidence:** source-verified (absence)
- **Where:** `src/farmbench/engine/observe.ts` (no `dressing` or wool-specific grade view);
  dressing shares inline at `src/farmbench/tools/registry/markets.ts:1576-1594`.
- **Why it matters:** the agent cannot observe expected dressing yield or the wool lot grade
  through `buildObservation`, so it cannot compare lots before committing a sale.
- **Fix:** publish `dressingYieldPct` per species in the animal-sale opportunity and include the
  stamped wool lot grade in the inventory view.
- **Positive regression:** observation shows the same dressing share the payout later uses.
- **Negative regression:** a caller-supplied dressing value is ignored/rejected, never priced.
