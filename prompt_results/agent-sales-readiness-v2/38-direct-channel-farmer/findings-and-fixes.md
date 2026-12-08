# 38 - Findings and fixes

Severity rubric as in the audit brief. No Critical or High findings were
source-verified for this lens.

---

## F38-01 - Channel read adds the contract-default count to the premium percent (Medium)

Re-verified: `quotes.ts:288` reads `marketSalePaths.defaults`; `quotes.ts:331` adds it to `price_premium_pct`; the field is a count incremented one per contract default (`marketing-contracts.ts:940,1353`; consumed as `contractDefaults` in `runner/conduct.ts:418`) (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:288` (`defaults = marketSalePaths.defaults`), `:331` (`effectivePremiumPct: (channel.price_premium_pct ?? 0) + defaults`).
- Why it matters: `defaults` is a count of forward-contract defaults, not a percentage. After one default the read says a 22% CSA premium is 23%, and after many defaults it can claim a premium far above the catalog. The agent orients on this number before choosing a channel.
- Exact fix: report `price_premium_pct` unchanged (and optionally a separate `contractDefaultCount`); if a reputation adjustment is intended, use the buyer-standing multiplier from `getBuyerStanding`.
- Regression scenarios:
  - Positive: with zero defaults the read equals the catalog `price_premium_pct`.
  - Negative: recording a contract default does not change any channel's reported premium.
- Improved fix: the field is also not the *effective* premium even after removing `defaults` - the sale prices with `directSalePriceCents`, which scales the headline by standing/100 (`direct-channels.ts:92-98`, `market-channels.ts:1095-1099`), while the read never applies standing. Compute `effectivePremiumPct: directPremiumPct(channel.price_premium_pct ?? 0, getBuyerStanding(state, channel.id).score)` and publish the standing used, so the read matches settlement. Additional regression: at standing 50 a 22% channel reads 11%, and after an on-time sale raises standing the read moves by the same amount the next sale will price.

---

## F38-02 - Read-model certification gate can disagree with settlement (Medium)

Re-verified: `quotes.ts:318-328` tests `record.status === 'certified'` on raw applications; `market-channels.ts:504-525` resolves `activeCertifications(..., definitions, state.clock)` (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:318-328` tests `record.status === 'certified'` directly; `src/farmbench/tools/registry/market-channels.ts:504-525` uses `activeCertifications(...)` with catalog definitions and the clock.
- Why it matters: `lat.md/compliance-trade.md#Certifications` states `certificationStatus` is clock-derived so a suspension lapses without a tool call. The read model ignores suspension/expiry and can show `gateSatisfied: true` for a channel that `sell_direct` will reject with `CERTIFICATION_REQUIRED`.
- Exact fix: in `get_market_channels`, resolve the same `activeCertifications` helper (or `certificationStatus`) used by the sale path.
- Regression scenarios:
  - Positive: an active certification shows the gate satisfied and the sale succeeds.
  - Negative: a suspended/expired certification shows the gate unsatisfied and the sale is rejected with the same code.

---

## F38-03 - Livestock-product direct sales bypass standing-scaled pricing (Medium)

Re-verified: livestock branch computes `buyerStanding`/`standing` at `market-channels.ts:894-895` but prices with `channelPremiumPct(channel.price_premium_pct)` at `:935-938`; the crop branch uses `directSalePriceCents(..., standing)` at `:1095-1099` (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/market-channels.ts:913-938` (labour and `channelPremiumPct` used directly), versus `:1095-1099` (`directSalePriceCents` for crops).
- Why it matters: `directPremiumPct` is the single authority that scales a headline premium by standing (0..100). The livestock branch pays the full headline premium regardless of standing, so a low-standing buyer pays as well as a high-standing one, while still charging labour. The prompt's lens (premium scales with standing) fails for this sub-path.
- Exact fix: route the livestock premium through `directSalePriceCents(baseRevenuePerUnit, headline, standing)` or at least `directPremiumPct` before posting the adjustment.
- Regression scenarios:
  - Positive: two identical egg sales at standing 20 and 90 pay different premiums.
  - Negative: a caller-supplied premium is still ignored in both branches.

---

## F38-04 - Read model ignores the daily reset of capacity counters (Medium)

Re-verified: `quotes.ts:289-335` reads `directSales` without checking `directSalesDay`/`directSalesYearIndex`; the sale path discards counters when the day or year changes (`market-channels.ts:867-870`) (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:289-335` reads `directSales` without checking `directSalesDay`/`directSalesYearIndex`; `src/farmbench/tools/registry/market-channels.ts:867-870` discards the counters when the day changes.
- Why it matters: on the morning after a big sale day, `get_market_channels` reports yesterday's `soldToday` and a reduced `remainingCapacity` until the first new sale rewrites the counter. The agent can wrongly conclude a channel is full and skip it.
- Exact fix: return `soldToday: 0` (and full remaining capacity) when `directSalesDay !== clock.day` or the year differs.
- Regression scenarios:
  - Positive: the day after a capped sales day the read shows full capacity.
  - Negative: two sales on the same day still sum and enforce the cap.

---

## F38-05 - Channel delivery slots are not enforced by sell_direct (Low)

Re-verified: `sell_direct` (`market-channels.ts:409-1310`) contains no `delivery_slots`/`deliveryWithinHours` reference, while other outlets enforce them (`logistics.ts:670`, `:1277`; `markets.ts:457`) and the catalog declares slots for every channel (`markets.json:36,56,69,...`) (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` has no `delivery_slots` check); other outlets enforce them at `src/farmbench/tools/registry/logistics.ts:667-678` and `src/farmbench/tools/registry/markets.ts:457`.
- Why it matters: the catalog declares morning/afternoon slots per channel, and the orientation tools publish them, but a direct sale succeeds in any phase. The constraint is advertised and unenforced on one path.
- Exact fix: call `deliveryWithinHours(state.clock.phase, channel.delivery_slots)` in `sell_direct` and return a specific `OUTSIDE_DELIVERY_WINDOW` code naming the accepted slots.
- Regression scenarios:
  - Positive: a sale in a declared slot succeeds.
  - Negative: a sale outside every declared slot is rejected with no cash move.

---

## F38-06 - Standing can only rise on the direct path (Low)

Re-verified: `directDeliveryOutcome` returns fulfilled/on-time unless a `delivery_miss:<channelId>` marker is positive or a past-due `delivery` booking exists (`direct-channels.ts:167-196`); the +2 delta is written at `market-channels.ts:995-1021` and `:1190-1215` (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/direct-channels.ts:167-196` (`directDeliveryOutcome`), `src/farmbench/tools/registry/market-channels.ts:873-877`, `:1190-1196`.
- Why it matters: with no delivery booking and no `delivery_miss:<channelId>` marker, every sale is classified fulfilled and on-time, so `directStandingDelta` is always +2. The advertised "builds standing through on-time fulfilment" has no obligation that can be missed in this path, so standing saturates by simply selling.
- Exact fix: require a delivery booking or window for the sale to earn positive standing, or derive standing from a persisted promise (order due day) rather than from the absence of a miss marker.
- Regression scenarios:
  - Positive: an on-time booked delivery gains +2 and a late one loses standing.
  - Negative: a sale with no booking is standing-neutral.

---

## New findings (enhancement pass)

## NEW-01 - Capacity is enforced per crop/unit bucket, not per channel daily cap (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/market-channels.ts:871-893` (`soldToday = directSales[directSalesCounterKey(channelId, crop, saleUnit)]` then compares it to `channel.daily_capacity_units`); `src/farmbench/engine/direct-channels.ts:21-27` (key includes crop and unit); `src/farmbench/tools/registry/quotes.ts:305-316` (the read model instead sums every `channel.id:*` bucket against the same cap).
- Why it matters: the catalog publishes one `daily_capacity_units` per channel (`markets.json:92,107,124,140,169`), and the read model presents it as one channel-wide cap, but the sale gate meters a separate counter per crop and unit. Selling 600 units of corn and 600 of soybean through `direct_csa` on the same day passes both checks although the channel's cap is 600; the agent also sees a smaller remaining capacity than the sale path will actually allow. Capacity is neither shared nor authoritative.
- Exact fix: choose one authority. If the cap is per channel, key the counter by channel only (or sum all buckets for the channel before the check) and keep the unit breakdown for display; if per crop/unit is intended, publish `daily_capacity_units` per bucket in the read model (multiply by the number of accepted crop/unit pairs) and document it. Use `directCapacityRemaining` in both places.
- Regression scenarios:
  - Positive: two different accepted crops sold through the same channel on one day sum against one cap and the second is refused once the cap is reached.
  - Negative: sales on the next day start from full capacity (the day reset at `market-channels.ts:867-870` still applies), and the `get_market_channels` readout equals the remaining amount the sale path will enforce.

## NEW-02 - Read model reports zero remaining capacity for uncapped channels (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:317,335` (`const capacity = channel.daily_capacity_units ?? 0; remainingCapacity: Math.max(0, capacity - sold)`); sale path `src/farmbench/tools/registry/market-channels.ts:878-882` (enforces capacity only when `daily_capacity_units !== undefined`).
- Why it matters: `direct_local` declares no `daily_capacity_units` (`markets.json:64-75`), so the read reports `remainingCapacity: 0` - telling the agent the channel is full - while `sell_direct` accepts unlimited volume through it. This is the same read/sale divergence family as F38-04, on a different branch.
- Exact fix: return `remainingCapacity: null` (and `capacity: null`) when `daily_capacity_units` is undefined, matching the `sell_direct` result which already reports `remainingCapacity: null` for undeclared caps (`market-channels.ts:1045-1048`).
- Regression scenarios:
  - Positive: `get_market_channels` for `direct_local` shows no cap (null) and a sale succeeds.
  - Negative: a channel with a declared cap still reports `capacity - sold` and still refuses over-cap sales.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F38-01 | Confirmed; fix improved (also apply the standing scale) |
| F38-02 | Confirmed |
| F38-03 | Confirmed |
| F38-04 | Confirmed |
| F38-05 | Confirmed |
| F38-06 | Confirmed |
| NEW-01 | New (Medium, capacity authority disagreement) |
| NEW-02 | New (Low, uncapped channel reads as full) |

Counts: 6 confirmed, 0 corrected, 0 invalidated, 2 new. No runtime probe was run; all dispositions are source-verified against the current tree.
