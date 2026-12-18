# Seasonal-price-path farmer — agent sales readiness audit

Persona lens: a seeded, mean-reverting seasonal price path with pre-harvest and
harvest pulses should decide when a sale pays. This audit checks whether that
narrow sales tech tree works end-to-end through the public tool surface over a
365-day season.

- Repo: `farmer-bench` at `/workspace/farmer-bench`
- Prompt: `prompts/sales-prompts/01-seasonal-price-path-farmer.md`
- Fixed seed: `1` (market-path and dispatcher probes under `probes/`)
- Tests were **not** run (operator compute restriction). Evidence is
  file/symbol caller chains plus the lightweight probes in `probes/`.

## Verdict

**Not agent-ready for this persona.** The seeded path, the evening close, the
tick wiring and caller-price rejection are real and reproducible. But spot-family
payables are capped at the lot's book value, so the pre-harvest premium above
book cannot be captured; the pre-harvest pulse is weaker than the path's own
noise; volatility is an unprovenanced literal; and the two timing-tool surfaces
(`sell_spot` schema, `place_limit_order`) have reachability defects.

## Stage documents

| # | Stage | Status | Document |
|---|-------|--------|----------|
| 1 | Orientation | Pass with gaps | [01-orientation.md](01-orientation.md) |
| 2 | Seeded daily path | Pass | [02-seeded-daily-path.md](02-seeded-daily-path.md) |
| 3 | Seasonal factor | Gaps | [03-seasonal-factor.md](03-seasonal-factor.md) |
| 4 | Price profile state | Gaps | [04-price-profile-state.md](04-price-profile-state.md) |
| 5 | Market system wiring | Pass | [05-market-system-wiring.md](05-market-system-wiring.md) |
| 6 | Timing decision | Gaps | [06-timing-decision.md](06-timing-decision.md) |
| 7 | Caller-price rejection | Pass | [07-caller-price-rejection.md](07-caller-price-rejection.md) |
| 8 | Settlement and evidence | Gaps | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Findings

Severity-ranked findings with exact file/symbol fixes:
[findings-and-fixes.md](findings-and-fixes.md).

Top three:

1. **High** — spot-family settlement caps the payable at lot book value
   (`market-sale-paths.ts#settledLotPriceCents`), so a 514c pulse quote settles
   at 460c while a 403c harvest quote settles at 403c.
2. **Medium** — the pre-harvest pulse is cancelled by the harvest pulse and
   buried under the path's own 2.9% noise (`markets.ts#seasonalMarketFactor`).
3. **Medium** — the `sell_spot` provider schema omits `quantity`/`lotId`, and
   `place_limit_order` publishes its only real argument (`priceCents`) as
   `readOnly`, so schema-following agents cannot drive the timing tools.

## Probes

All probes are fixed-seed (`'1'`), provider-free and test-suite-free:

- `probes/probe-market-path.ts` — 365 evening steps: determinism, idempotency,
  seasonal extremes, realized windows, deviation AR(1), quote units.
- `probes/probe-pulse-sale.ts` — settles a 100-bu corn lot at pulse days and at
  the strongest quote day through `sellSpotLot`.
- `probes/probe-spot-sale.ts` — real dispatcher sale at seed 1 plus forged
  caller price and a direct engine caller price.
- `probes/probe-limit-order-schema.ts` — `place_limit_order.priceCents`
  readOnly schema and the resulting zero-price expiry.
- `probes/probe-limit-order-id.ts` — scheduled-id collision after an order is
  removed.
