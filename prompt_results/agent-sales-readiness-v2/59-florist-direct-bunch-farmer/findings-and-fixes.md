# Findings and fixes - 59 florist direct bunch farmer

## High

### F59-01 - Delivery standing can credit an on-time sale after a miss
- **Severity**: High (standing feedback materially wrong).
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

### F59-04 - Standing applied twice to the price
- **Severity**: Medium (unverified double penalty).
- **Evidence**: source-verified for both applications; intent unverified.
- **Where**: `src/farmbench/engine/direct-channels.ts:92-112` (premium scaled by standing) and
  `src/farmbench/engine/market-sale-paths.ts:614-627`, `:702-709` (counterparty multiplier),
  called from `market-channels.ts:1095-1115`.
- **Why it matters**: a low-standing farm loses premium once and then has the already-discounted
  price multiplied again by `reputationPriceMultiplier(standing)`.
- **Fix**: apply standing in one place and document it.

## Low

### F59-05 - Direct labour hourly rate is a provisional literal
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/direct-channels.ts:11-12` (1,800 cents/hour).
- **Why it matters**: it is live and posted, but not tied to payroll or a loaded wage; the design
  doc repeats the number (`lat.md/marketing-channels.md:31`).
- **Fix**: derive from the wage authority or record a calibration basis.

### F59-06 - Florist `buyer_contact_id` is unused by the sale
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `markets.json:111` (`elevator-staff`), `market-channels.ts:894` (uses `channelId`).
- **Why it matters**: the channel declares a contact identity that the standing read ignores, so
  the catalog field is dead.
- **Fix**: use the contact in the standing key or remove the field.
