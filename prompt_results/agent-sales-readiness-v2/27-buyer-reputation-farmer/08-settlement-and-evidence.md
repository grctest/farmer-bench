# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## The 365-day season probe (`--seed 1`)

`run/probe-season.ts` starts at day 110 (corn's planting window), injects one
seed-corn lot and runs real phase ticks to day 365:

```json
{"crashed":null,
 "events":["plant:OK@110",
   "growth@125:stage=emergence,gdd=183/1425",
   "growth@150:stage=vegetative,gdd=525/1425",
   "growth@175:stage=flowering,gdd=858/1425",
   "growth@200:stage=grain_fill,gdd=1117/1425",
   "growth@225:stage=grain_fill,gdd=1297/1425",
   "harvest:QUEUED@239","harvest-queued:WO-002","harvest-activate:OK@239"],
 "finalDay":365,"cashCents":1758323,
 "finalReputation":{"id":"elevator","score":50,"defaults":0,"band":"neutral"},
 "finalDefaults":0,"finalBlacklist":[]}
```

What the season shows:

- The corn stand grows to maturity (gdd 1425 reached around day 239), then
  `harvest_field` creates WO-002 as `QUEUED`; `activate_work_order` returns OK
  but the harvest never produces a corn lot before day 365. With no harvested
  lot there is no `sell_spot`, no forward/deferred contract (both were gated on
  a harvested lot) and **no reputation change**.
- The elevator stays at score 50 / `neutral`, defaults 0, blacklist empty.
- Every observation sample (day 110, 250, 300, 365) lacks `sales.buyerStanding`
  and `sales.contracts` (`buyerStandingPresent: false`, `contractsPresent:
  false`; `salesChars` 5,037–5,397, above the 900 budget).
- NAV/cash are unaffected by any of the counterparty mechanics: no sale ran.

This is a season-level blocker for the lens: a normal agent cannot reach a
harvested lot in a year, so the reputation-to-cash loop cannot start from a
plain playthrough. (The 26-traceability report recorded the same empty-harvest
result: `cornLots: []`.) The value-flow claims below therefore use targeted
seed-1 dispatcher probes with a documented harvested-lot injection.

## Value actually landing (targeted seed-1 probes)

| Mechanism | Probe | Observed |
|---|---|---|
| Sale → reputation state | `probe-reputation-loop.ts` (`SALE_MUTATES_SCORE`) | 50 → 52 after a 5,000 bu corn spot sale (`sale settled`) |
| Spot price downside | `PRICE_EFFECT` | score 25 → 449c/bu, cash 2,209,301 vs 2,263,794 at neutral (−54,493c) |
| Spot price upside | `PRICE_EFFECT` | score 75/100 → quote 471/483c but effective 460c, cash **identical** (clamped) |
| Forward delivery price | `probe-contracts-default.ts` (`FORWARD_DELIVERY`) | score 50 → 423,000c; score 100 → 444,000c; cash +280,697 vs +301,697 |
| Forward shortfall terms | `FORWARD_SHORTFALL` | buyback 473,000c (score 50) vs 471,000c (score 100) |
| Deferred-pay receivable | `DEFERRED_PAY` | receivable 405,000c booked at delivery, `0` after payment, `settled`; cash +257,768; no default |
| Default / blacklist | `BUYER_DEFAULT_REACHABILITY` | `defaults: 0`, `blacklistedBuyers: []`, appeal says "buyer is not blacklisted" |
| Blacklist gate | `DEFAULTS_AND_BLACKLIST` / `PERSISTED_BLACKLIST` | injected score 0 or listed buyer → `sell_spot` `BUYER_SUSPENDED` |
| Wet-lot forward settlement | `WET_LOT_FORWARD_DELIVERY` | `TypeError: forward contract FWD-0-1-0001 is invalid` on the next tick |

## Is the value real or cosmetic?

- **Real**: reputation is persisted state; a sale moves it; a forward delivery
  pays the full `reputationPriceMultiplier` in cash; a deferred-pay receivable
  really lands in cash; a negative standing really lowers the spot quote; and a
  blacklisted state really suspends the sale tool.
- **Not landing / not reachable**:
  - the `sell_spot` premium side is clamped by the lot book value (F1), so the
    reputation upside is cosmetic on the main elevator sale path;
  - no public workflow produces a buyer default, so the blacklist and the
    `recordDefaultReputation` standing hit are cosmetic in normal play (F3/F4);
  - `reputationTermsMultiplier` only changes a shortfall by ~2,000c per 1,000 bu
    and a one-day pickup lag (F9);
  - a wet-lot forward delivery crashes the invariant before settlement (F5);
  - the buyer-standing observation slice is pruned (F6).

## Verdict

**The reputation state and part of the price/terms flow are real, but the
365-day season cannot reach the sale stage and the default/blacklist half is
unreachable.** The end-to-end loop "check reputation → contract → record
default → blacklist → verify removed" is **not** achievable through the public
tool surface: it works only when state is injected directly in engine probes.

See F1, F3, F4, F5 and F6 in [findings-and-fixes.md](findings-and-fixes.md).
