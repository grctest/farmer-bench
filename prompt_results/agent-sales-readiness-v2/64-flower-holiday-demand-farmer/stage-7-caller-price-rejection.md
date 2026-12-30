# Stage 7 — Caller-price rejection

**Question:** does a forged caller-supplied close get rejected in favour of the
engine quote, with the attempted aliases reported as ignored?

**Outcome:** `works` (`runtime-probed`).

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1`; direction check `2`. Probe blocks: `s7-forged-sell-direct`,
`s7-forged-demand`, `s7-sell-spot`, `honest-vs-forged`. Ledger deltas recorded
below.

## Observed result

| Call | Code | Price used | `ignoredArgs` | Cash delta |
|---|---|---|---:|---:|
| `sell_direct` 100 bunches at market 650 with `priceCents: 999999, price: 999999, grade: 'florist_a', premiumCents: 999999` | `OK` | 709 / bunch (650 × 1.09 standing 50) | `["priceCents","price","grade","premiumCents"]` | +64,900 |
| `settle_florist_demand` 50 with `priceCents: 999999, demandCapBunches: 999999` | `OK` | 650 / bunch | `["demandCapBunches","priceCents"]` | +32,500 |
| `sell_spot` on the flower lot with `priceCents: 999999` | `NON_BUSHEL_LOT` | n/a | — | **0** |

- Persisted grade is authoritative: `florist_a/b/c` lots at market 650 settle
  at 709 / 652 / 553 respectively (grade haircut 0 / 8% / 22%, premium 9%),
  and a caller `grade: 'florist_a'` is echoed in `ignoredArgs`.
- Two-run honest vs forged (seed 1, identical starting lot): cash delta
  +97,400, NAV delta −97,600, buyer standing delta −2, inventory identical —
  `identical: true`.
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:221`) covers the
  `priceCents`/`price`/`premiumCents` aliases; `sell_direct` reports every
  attempted alias rather than silently accepting it.
- `settledLotPriceCents` (`market-sale-paths.ts:645`) prices from the engine
  quote and state grade, with `bookValueIsCostBasisOnly: true` where a channel
  premium applies (`market-channels.ts:1320-1332`).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (`ignoredArgs` construction, price clamp flags)
- `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`
  (`bushelOnlyLotBlock`)
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`

## Status

- No caller-supplied price leaked into cash, receivables, NAV or standing.
- No fix required on this stage. The one residual issue is that `sell_direct`
  accepts the caller `grade` key as an ignored argument rather than refusing the
  call; that matches the published "ignored args" contract and is not a defect.
