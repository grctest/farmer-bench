# Stage 8 — Settlement and evidence

The terminal question is whether a fixed-seed 365-day year shows a fill landing in cash, receivables, NAV or buyer standing. Source shows the wiring is live, but the committed evidence is weak: the named `limit_order_fill` mechanic scenario records **zero** cash at placement and `profitCents: 0`, and no full-year seed is profitable.

## What works

- `docs/reference/scripted-year-baseline.json` lists `limit_order_fill` with `outcome: completed` and a balanced ledger; `tests/unit/runner/p0-driver-evidence.test.ts:52-58,73-81` explicitly asserts that this scenario records `NOT_SIMULATED` at placement with `targetValueFlowCents: 0` and balanced books.
- The night engine's fill branch (`src/farmbench/engine/market-system.ts:965-985`) posts real cash and reputation, and `tests/unit/engine/p0-markets-core-integrity.test.ts:304` asserts a positive fill flow under seed 1 in a focused state test. [[lat.md/validity-evidence#Baselines]]
- Full-year seeds 2/3 are profitable and seed 1 is not: `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275 cents.

## What is broken or missing for an AI agent

- **F-07 — no full-year fill evidence.** The `limit_order_fill` mechanic artifact reports zero cash flow because only the placement tool is invoked; the committed year never publishes a fill count or fill cash, so an agent cannot verify that the night path fired during a real season.
- **F-07 — no profitable seed / prose drift.** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 instead of the artifact's −470,673 / +883,993 / +1,511,275. No order-driven lifecycle driver publishes a profitability band.
- **F-06:** the zero-cash mechanic artifact can be misread as "limit path is cosmetic"; a per-night fill count would disambiguate it from the source-verified night engine.

## How to fix

- Extend `runSalesMechanicScenario('limit_order_fill')` to advance at least one Night after placement and publish `fills`, `fillCents` and buyer-standing delta in the artifact while keeping the placement code `NOT_SIMULATED`.
- Add a limit-driven full-year scenario with a published NAV band; regenerate README/CHANGELOG/lat prose from the artifact.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `tests/unit/runner/p0-driver-evidence.test.ts:52-58,73-81`; `tests/unit/engine/p0-markets-core-integrity.test.ts:304`; `market-system.ts:965-985`; `README.md:3`. Runtime seed-1 probe unavailable (EIO), see folder README.
