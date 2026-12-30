# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Outcome:** `works` for a short sale sequence (cash and buyer standing move,
NAV reconciles); the full 365-day tick loop was **not** executed under the
time cap and is recorded as an evidence gap. The end-to-end holiday-pulse
premise still fails on Stage 3. (`runtime-probed` + `source-verified`.)

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1`; direction check `2`. Probe blocks: `s8-settlement`,
`honest-vs-forged`, `demand-partial`. The 365-day price path was run in
`s2-path`; the full 1,460-tick farm simulation was not.

## Observed result

Seed 1, held 300-bunch `florist_a` lot (market 650), one direct sale of 100
bunches plus one demand settlement of 50:

| effect | seed 1 | seed 2 |
|---|---:|---:|
| direct code / revenue | `OK` / 70,900 | `OK` / 70,900 |
| direct labour (2 min/bunch @ $18/h) | 6,000 | 6,000 |
| demand code / revenue | `OK` / 32,500 | `OK` / 32,500 |
| **cash delta** | **+97,400** | **+97,400** |
| **receivables delta** | **0** (cash sale) | **0** |
| **NAV delta** | **−97,600** | **−97,600** |
| **buyer standing delta** | **−2** (50 → 48) | **−2** |
| inventory left | 150 bunches, grade `cull`, value 130,000 | same |

- Cash lands through one ledger entry (debit cash / credit `crop_sales`) —
  `flower-enterprise.ts#settleFloristDemand` and `sellSpotLot`. There is no
  receivable because the flower demand and direct channels settle at cash.
- The inventory remainder after the partial demand settlement has
  `valueCents` 130,000 for 150 bunches (866.7/bunch) — see Stage 6 / finding F2.
- **Buyer standing falls by 2 on an ordinary sale.** `directDeliveryOutcome`
  returns `{ fulfilled: true, deliveredOnTime: false }` when there is no
  `scheduled` delivery booking (`direct-channels.ts:167-201`), and
  `directStandingDelta(true, false) = -2`. Since the direct premium is
  `18% × standing/100` (`directSalePriceCents`), a daily florist sale erodes its
  own premium: at standing 0 the 18% headline becomes 0%.
- The 365-day premise is also contradicted by the counterfactual harness: the
  `64-flower-holiday-demand-farmer` lens is a *priced proxy* lot
  (`lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES`, 650/300 cents),
  not a live holiday-pulse settlement.

## Source symbols inspected

- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`,
  `advanceFlowerEnterpriseNight`
- `src/farmbench/tools/registry/market-channels.ts#sell_direct`
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/direct-channels.ts#directStandingDelta`,
  `directDeliveryOutcome`
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/market-system.ts#createMarketSystem` (live nightly
  driver; only runs on the evening phase, in `systems.ts`)
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES`

## Evidence gap

The 365-day tick loop (1,460 ticks) was not executed because of the probe time
cap; only the deterministic 365-day price path and short sale sequences were
run. All other stage findings are backed by fixed-seed probes. Treat the
long-run compounding of the standing −2 penalty and any season-long demand
headroom exhaustion as source-verified but not runtime-probed over a full year.

## Fixes

1. Do not dock standing for an immediate direct sale with no delivery booking:
   return a neutral `fulfilled` outcome (0) or create an implicit on-time
   booking in `directDeliveryOutcome`.
2. If the holiday spike should be monetizable, pair the Stage 3 pulse fix with
   a holiday-specific demand headroom (currently annual 120–480 bunches).
3. Add a fixed-seed 365-day integration probe that records terminal cash,
   receivables, NAV and standing deltas, so this stage does not remain a gap.
