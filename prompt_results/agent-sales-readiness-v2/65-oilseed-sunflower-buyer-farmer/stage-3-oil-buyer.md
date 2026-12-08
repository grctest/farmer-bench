# Stage 3 — Oil-manufacturer buyer

Is there a live oil buyer channel that quotes ¢/lb and pays cash, or does the lot fall to a generic elevator bushel quote?

**Result: mint defect (unit inversion) — the channel exists but underpays by ~30×.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured; source-derived expectation below.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| `oil_crush` channel exists, 4% premium, capacity unit `lb`, sunflower in `lb` | markets.json `oil_crush` | src/farmbench/catalog/data/markets/markets.json:133-149 | source-verified |
| Sale unit for oil_crush/sunflower resolves to `lb` | `channelSaleUnit` | src/farmbench/engine/direct-channels.ts:42-47 | source-verified |
| Market quote unit for sunflower is `bu` | `marketPriceUnit` | src/farmbench/engine/markets.ts:266-278 | source-verified |
| Catalog per-pound price is seeded verbatim as the market quote | `marketBasePrices` | src/farmbench/engine/scenario.ts:638-645 | source-verified |
| When lot unit is `lb` and quote unit is `bu`, base price is divided by test weight | oilseed conversion | src/farmbench/tools/registry/market-channels.ts:1064-1073 | source-verified |
| Resulting base is `max(1, round(25/30)) = 1` ¢/lb before the premium | arithmetic on the above | — | source-derived |

## Source-derived arithmetic (not probed)

- Catalog price 25¢/lb is stored as market price 25.
- The oil buyer converts `25 / 30 ≈ 0.83` → floored to `1` ¢/lb, then applies `4% × standing/100` premium.
- A 2200 lb lot therefore pays ≈ 2200 × ~1¢ ≈ $22, versus ≈ 2200 × 25¢ = $550 at the per-pound basis.
- The elevator/spot path (Stage 8) does **not** use this lb→bu division; `sell_spot` pays `catalog 25¢/lb × quote/rawQuote` (≈25¢/lb at full standing, `markets-tool-sell-spot.ts:438-453`), so it pays ≈25¢/lb for the same pounds.

The oil manufacturer is the advertised best outlet for oilseed but pays the least, because the per-pound catalog quote is treated as a per-bushel quote and then divided by 30. This is the unit-leak the lens is looking for, in the price direction.
