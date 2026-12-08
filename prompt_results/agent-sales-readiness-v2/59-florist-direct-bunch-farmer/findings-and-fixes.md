# Findings and fixes - 59 florist direct bunch farmer

## High

### F59-01 (High -> Medium) - Delivery standing can credit an on-time sale after a miss
- **Severity**: High -> **Medium** (standing feedback is wrong, but the miss penalty is still posted
  and dominates the +2).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/direct-channels.ts:167-196` (`directDeliveryOutcome`),
  `src/farmbench/tools/registry/market-channels.ts:873-877` (called with the sale quantity),
  `src/farmbench/engine/market-system.ts:933-960` (Night posts the penalty then zeroes
  `delivery_miss:<buyer>`).
- **Why it matters**: the outcome's only miss signal is a funds counter that Night clears in the
  same pass that charges it, so `deliveredOnTime` is usually true and `directStandingDelta` adds +2
  after a missed delivery. Separately, `deliveredQuantity` is the quantity being sold (>0), so
  `fulfilled` is always true and the -8 "unfulfilled" branch is unreachable. Standing then feeds the
  next premium through `getBuyerStanding`
  (`src/farmbench/engine/buyer-standing.ts:109-118`).
- **Fix**: persist a durable per-channel miss/late history (or read the standing delta already
  written under the buyer id at `market-system.ts:919-922`) and compute the outcome from it; allow
  the unfulfilled case to be driven by a real missed booking.
- **Positive regression**: create a past-due delivery booking for `florist_direct`, run Night, then
  sell -> `nextStanding` decreases, not increases.
- **Negative regression**: clean on-time sale -> `nextStanding` increases by 2.
- **Correction**: the outcome is not driven by the funds counter alone - it also checks past-due
  delivery bookings (`direct-channels.ts:180-194`). But Night deletes each missed booking
  (`market-system.ts:982`) and zeroes the marker (`:950-960`) right after posting the standing
  penalty (`:919-922`), so a sale on the following day sees neither signal and adds +2. A second
  defect makes it worse: the sale writes `nextStanding` - a blend of reputation and delivery
  standing from `getBuyerStanding` (`buyer-standing.ts:109-118`) - back into
  `counterpartyStanding[channelId]` (`market-channels.ts:1190-1216`), overwriting the delivery
  component with the blend and diluting the recorded miss penalty on every sale.
- **Improved fix**: keep the delivery-standing component separate from the blended score, write
  only the delivery delta to `counterpartyStanding`, and drive `fulfilled` from a persisted
  booking/miss record rather than the sale quantity.

### F59-07 - The published 365-day evidence for this prompt is a priced proxy
- **Severity**: High (materially misleading evidence).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1551-1558` and
  `:1540-1543`.
- **Why it matters**: lens 59 is `proxyLens(marketLens(..., 'florist direct bunch quote (priced
  proxy)', 620, 300))`, marked `proxy: true` because the mechanic is "advisory-only and whose seam
  is a priced proxy". It compares market price 620 vs 300; it never sells a bunch, never charges
  labour and never touches the florist channel. The economic claim of the prompt is therefore not
  supported by the committed artifact.
- **Fix**: add a non-proxy arm that harvests cut flowers and sells bunches through `sell_direct`
  at `florist_direct`.
- **Positive regression**: the new arm shows a positive NAV/cash delta versus control on seed 42.
- **Negative regression**: a cull-grade arm cannot sell at `florist_direct` (UNACCEPTED_GRADE).
- **Re-verified**: `proxyLens(marketLens('59-florist-direct-bunch-farmer', 'florist direct bunch
  quote (priced proxy)', 620, 300))` is still the only lens 59 entry
  (`lifecycle-drivers-environmental.ts:1551-1559`); `proxyLens` still sets `proxy: true`
  (`:1540-1543`). Confirmed.
- **Fix assessment**: Valid. Correct the negative regression: a cull lot at `florist_direct` is not
  refused with `UNACCEPTED_GRADE` - the sale path pays for its disposal and returns OK with
  `disposal: true` (`market-channels.ts:619`, `:650-676`, `:715-738`).

## Medium

### F59-02 - Daily capacity is counted per crop, not per channel
- **Severity**: Medium (economically exploitable).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/direct-channels.ts:21-27`,
  `src/farmbench/tools/registry/market-channels.ts:871-893`,
  `src/farmbench/catalog/data/markets/markets.json:104-108`.
- **Why it matters**: the florist channel accepts two crops but its 2400/day cap is applied to
  `florist_direct:cut_flowers:bunch` and `florist_direct:sunflower_flowers:bunch` separately, so
  4800 bunches can be sold per day.
- **Fix**: key the daily counter by channel (unit still included for display), or split the cap.
- **Positive regression**: sell 2400 cut-flower bunches, then 1 sunflower bunch -> `CAPACITY_EXCEEDED`.
- **Negative regression**: 2400 cut-flower bunches alone settle.
- **Re-verified**: `directSalesCounterKey` is still `${channelId}:${crop}:${unit}`
  (`direct-channels.ts:21-27`) and the sale gate compares `quantity` against that key's `soldToday`
  (`market-channels.ts:866-893`); `florist_direct` still lists both crops with one 2400 cap
  (`markets.json:101-108`). Confirmed.
- **Additional evidence**: `get_market_channels` aggregates every `florist_direct:*` key against
  the same 2400 cap when no `cropId` is supplied (`src/farmbench/tools/registry/quotes.ts:305-335`),
  so the readout and the per-crop sale counter disagree about what the cap applies to.
- **Fix assessment**: Valid; changing the key affects both the sale and the readout, so re-run the
  `get_market_channels` remaining-capacity regression too.

### F59-03 - Two flower grade resolvers disagree
- **Severity**: Medium (hidden fallback).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/market-channels.ts:126-150`,
  `src/farmbench/engine/flower-quality.ts:240-255`.
- **Why it matters**: `directSaleEffectiveGrade` returns the raw `lot.grade ?? ''`, while
  `persistedFlowerSaleGrade` falls back to the storage-quality snapshot and floors to `cull`. The
  accepted-grade gate uses the first, the cull disposal path uses the second, so a snapshot-graded
  lot is judged inconsistently.
- **Fix**: use `persistedFlowerSaleGrade` inside `directSaleEffectiveGrade` for flower lots.
- **Positive regression**: lot with snapshot `florist_b` and no stamp sells at `florist_direct`.
- **Negative regression**: lot with no grade anywhere is treated as `cull` and refused.
- **Re-verified**: both resolvers are unchanged (`market-channels.ts:126-150`,
  `flower-quality.ts:240-255`); the acceptance gate still calls the raw-grade resolver
  (`market-channels.ts:613-627`) while disposal still calls the persisted one (`:184-195`,
  `:655-657`). Confirmed.
- **Fix assessment**: Valid; keep the mycotoxin `sample` gate in the unified resolver.

### F59-04 - Standing applied twice to the price
- **Severity**: Medium (unverified double penalty).
- **Evidence**: source-verified for both applications; intent unverified.
- **Where**: `src/farmbench/engine/direct-channels.ts:92-112` (premium scaled by standing) and
  `src/farmbench/engine/market-sale-paths.ts:614-627`, `:702-709` (counterparty multiplier),
  called from `market-channels.ts:1095-1115`.
- **Why it matters**: a low-standing farm loses premium once and then has the already-discounted
  price multiplied again by `reputationPriceMultiplier(standing)`.
- **Fix**: apply standing in one place and document it.
- **Re-verified**: `directPremiumPct` still scales the headline by `standing/100`
  (`direct-channels.ts:92-98`); `settledLotPriceCents` still applies
  `reputationPriceMultiplier(input.counterpartyScore)` (`market-sale-paths.ts:614-627`, `:702-709`);
  the sale passes `standing` as `counterpartyScore` (`market-channels.ts:1100-1115`). Confirmed.
- **Additional evidence**: `counterpartyScore` is only passed when
  `counterpartyStanding[channelId]` already exists (`market-channels.ts:1111-1113`), so the double
  application starts on the second sale at a channel, not the first.
- **Fix assessment**: Valid; document before removing one leg, since the counterparty multiplier also
  carries the regulator compliance factor.

## Low

### F59-05 - Direct labour hourly rate is a provisional literal
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/direct-channels.ts:11-12` (1,800 cents/hour).
- **Why it matters**: it is live and posted, but not tied to payroll or a loaded wage; the design
  doc repeats the number (`lat.md/marketing-channels.md:31`).
- **Fix**: derive from the wage authority or record a calibration basis.
- **Re-verified**: `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` is unchanged (`direct-channels.ts:12`)
  and is the default in `directLabourCostCents` (`:129-144`); the doc still repeats "$18/h"
  (`lat.md/marketing-channels.md:31`). Confirmed.

### F59-06 - Florist `buyer_contact_id` is unused by the sale
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `markets.json:111` (`elevator-staff`), `market-channels.ts:894` (uses `channelId`).
- **Why it matters**: the channel declares a contact identity that the standing read ignores, so
  the catalog field is dead.
- **Fix**: use the contact in the standing key or remove the field.
- **Re-verified**: `buyer_contact_id` is read only for `COUNTERPARTY.elevatorStaff`
  (`src/farmbench/tools/registry/community.ts:129-148`); `buyerStandingKey` maps only the elevator
  staff contact to the elevator (`buyer-standing.ts:32-54`), and `sell_direct` reads standing by
  `channelId` (`market-channels.ts:894`). Confirmed.

## New findings (enhancement pass)

### NEW-01 - `settle_florist_demand` is a second florist sale path that skips grades, capacity, labour and standing
- **Severity**: High (advertised constraints bypassed on a live sale path).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/diversification.ts:598-640`
  (`settle_florist_demand`), `src/farmbench/engine/flower-enterprise.ts:259-460`
  (`settleFloristDemand`).
- **Why it matters**: this tool sells held flower bunches straight to the florist at the market
  price (`flower-enterprise.ts:330-366`), but unlike `sell_direct` it never reads the channel's
  `accepted_grades`, never applies `daily_capacity_units` (only a separate demand headroom), never
  posts bunching labour, and never moves buyer standing. Leftovers of sold lots are silently
  re-graded to `cull` (`:371-403`) without the paid disposal the cull boundary is supposed to
  require. So the "accepted grades, daily capacity, labour, standing" lens has a second outlet that
  bypasses all four, and the agent can choose whichever outlet prices better.
- **Fix**: route `settle_florist_demand` through the same channel helpers as `sell_direct`
  (`channelAcceptsGrade`, `directCapacityRemaining`, `directLabourCostCents`,
  `directDeliveryOutcome`/standing persistence) or retire it in favour of `sell_direct`; charge
  disposal for culled leftovers.
- **Positive regression**: settle a `florist_b` bunch through `settle_florist_demand` -> accepted,
  capacity debited from the same `florist_direct` counter, labour posted, standing persisted.
- **Negative regression**: settle a cull lot -> refused with `QUALITY_REFUSED` and no cash, and an
  over-capacity request -> `CAPACITY_EXCEEDED`.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F59-01 | Corrected (High -> Medium; scheduled-booking check exists, but Night erases both signals; standing component overwritten) |
| F59-07 | Confirmed (negative regression corrected) |
| F59-02 | Confirmed (readout/counter disagreement added) |
| F59-03 | Confirmed |
| F59-04 | Confirmed (double application starts on the second sale) |
| F59-05 | Confirmed |
| F59-06 | Confirmed |
| NEW-01 | New |

Counts: 6 confirmed / 1 corrected / 0 invalidated / 1 new.
