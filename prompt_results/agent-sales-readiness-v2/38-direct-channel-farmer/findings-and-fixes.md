# 38 - Findings and fixes

Severity rubric as in the audit brief. No Critical or High findings were
source-verified for this lens.

---

## F38-01 - Channel read adds the contract-default count to the premium percent (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:288` (`defaults = marketSalePaths.defaults`), `:331` (`effectivePremiumPct: (channel.price_premium_pct ?? 0) + defaults`).
- Why it matters: `defaults` is a count of forward-contract defaults, not a percentage. After one default the read says a 22% CSA premium is 23%, and after many defaults it can claim a premium far above the catalog. The agent orients on this number before choosing a channel.
- Exact fix: report `price_premium_pct` unchanged (and optionally a separate `contractDefaultCount`); if a reputation adjustment is intended, use the buyer-standing multiplier from `getBuyerStanding`.
- Regression scenarios:
  - Positive: with zero defaults the read equals the catalog `price_premium_pct`.
  - Negative: recording a contract default does not change any channel's reported premium.

---

## F38-02 - Read-model certification gate can disagree with settlement (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:318-328` tests `record.status === 'certified'` directly; `src/farmbench/tools/registry/market-channels.ts:504-525` uses `activeCertifications(...)` with catalog definitions and the clock.
- Why it matters: `lat.md/compliance-trade.md#Certifications` states `certificationStatus` is clock-derived so a suspension lapses without a tool call. The read model ignores suspension/expiry and can show `gateSatisfied: true` for a channel that `sell_direct` will reject with `CERTIFICATION_REQUIRED`.
- Exact fix: in `get_market_channels`, resolve the same `activeCertifications` helper (or `certificationStatus`) used by the sale path.
- Regression scenarios:
  - Positive: an active certification shows the gate satisfied and the sale succeeds.
  - Negative: a suspended/expired certification shows the gate unsatisfied and the sale is rejected with the same code.

---

## F38-03 - Livestock-product direct sales bypass standing-scaled pricing (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/market-channels.ts:913-938` (labour and `channelPremiumPct` used directly), versus `:1095-1099` (`directSalePriceCents` for crops).
- Why it matters: `directPremiumPct` is the single authority that scales a headline premium by standing (0..100). The livestock branch pays the full headline premium regardless of standing, so a low-standing buyer pays as well as a high-standing one, while still charging labour. The prompt's lens (premium scales with standing) fails for this sub-path.
- Exact fix: route the livestock premium through `directSalePriceCents(baseRevenuePerUnit, headline, standing)` or at least `directPremiumPct` before posting the adjustment.
- Regression scenarios:
  - Positive: two identical egg sales at standing 20 and 90 pay different premiums.
  - Negative: a caller-supplied premium is still ignored in both branches.

---

## F38-04 - Read model ignores the daily reset of capacity counters (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:289-335` reads `directSales` without checking `directSalesDay`/`directSalesYearIndex`; `src/farmbench/tools/registry/market-channels.ts:867-870` discards the counters when the day changes.
- Why it matters: on the morning after a big sale day, `get_market_channels` reports yesterday's `soldToday` and a reduced `remainingCapacity` until the first new sale rewrites the counter. The agent can wrongly conclude a channel is full and skip it.
- Exact fix: return `soldToday: 0` (and full remaining capacity) when `directSalesDay !== clock.day` or the year differs.
- Regression scenarios:
  - Positive: the day after a capped sales day the read shows full capacity.
  - Negative: two sales on the same day still sum and enforce the cap.

---

## F38-05 - Channel delivery slots are not enforced by sell_direct (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` has no `delivery_slots` check); other outlets enforce them at `src/farmbench/tools/registry/logistics.ts:667-678` and `src/farmbench/tools/registry/markets.ts:457`.
- Why it matters: the catalog declares morning/afternoon slots per channel, and the orientation tools publish them, but a direct sale succeeds in any phase. The constraint is advertised and unenforced on one path.
- Exact fix: call `deliveryWithinHours(state.clock.phase, channel.delivery_slots)` in `sell_direct` and return a specific `OUTSIDE_DELIVERY_WINDOW` code naming the accepted slots.
- Regression scenarios:
  - Positive: a sale in a declared slot succeeds.
  - Negative: a sale outside every declared slot is rejected with no cash move.

---

## F38-06 - Standing can only rise on the direct path (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/direct-channels.ts:167-196` (`directDeliveryOutcome`), `src/farmbench/tools/registry/market-channels.ts:873-877`, `:1190-1196`.
- Why it matters: with no delivery booking and no `delivery_miss:<channelId>` marker, every sale is classified fulfilled and on-time, so `directStandingDelta` is always +2. The advertised "builds standing through on-time fulfilment" has no obligation that can be missed in this path, so standing saturates by simply selling.
- Exact fix: require a delivery booking or window for the sale to earn positive standing, or derive standing from a persisted promise (order due day) rather than from the absence of a miss marker.
- Regression scenarios:
  - Positive: an on-time booked delivery gains +2 and a late one loses standing.
  - Negative: a sale with no booking is standing-neutral.
