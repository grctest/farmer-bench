# 98 Stage 7 — Per-cut cost and delivery commitments

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**. SL-05 remains half-resolved.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Partial | `settle_florist_demand` tool (`registry/diversification.ts:601-641`); florist slots exist as catalog channel config (`florist_direct` morning, 2,400 bunches/day, `markets.json:101-116`) and slot **reservations** record intent without cash (`markets-specialty.ts:901+,1665-1721`) |
| Reachable | Partial | Slots are walk-in-capable: settlement consumes a reservation if present, else settles as walk-in (`markets-specialty.ts:1755-1759`) — no commitment is ever required |
| Executed | Partial | `settleFloristDemand` (`flower-enterprise.ts:255+`) sells same-day at the grade-adjusted quote with a seeded annual demand cap and once-per-day-per-crop key (:281-295); unsold remainder is culled to `cull` grade (:367-397). **No operator/crew input exists** — a short crew cannot miss, and a full crew cannot over-deliver against a commitment |
| Effective | Fail (persona) | No priced shortfall: search finds no crew-linked delivery-miss penalty; `deliveryWindowStandingDelta` moves buyer standing generically (`direct-channels.ts`), not from uncut stems. `setStandingDuty` cannot roster cutting (stage 4) |
| Observable | Partial | `settle_florist_demand` returns headroom/sold/culled; no alert projects "cut capacity < tomorrow's florist slot" |
| Settled/durable | Pass | Florist revenue posts `cash`/`crop_sales`; demand settlements persist per year |
| Repeatable | Pass | Daily settlement key prevents same-day double-draw |

Per-cut cost: stem-rate hours exist (`FLOWER_CUT_STEM_CUT_RATE=2500`, `labor.ts:25-40`) and feed the per-tick operator accrual (`labor-system.ts:898-912`), but completion labour is acre-rate based (48,000c/acre cut_flowers, `capacity.ts:220-225`) or wage-payable from acre hours — neither divides by realised bunches, so true cost-per-bunch is not read off any tool. `flowerEnterpriseBudget` (lat `flowers.md:47`) aggregates ledger revenue/labour/cooler by crop, which is the closest readout.

Finding: SL-09 (Medium, SL-05 still open half).
