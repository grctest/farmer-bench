# Stage 6 — Sale and profit — greenhouse farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

`sell_direct`, `sell_spot` where unit-eligible, `sign_specialty_contract`/`settle_specialty_contract` and `sign_marketing_contract` must enforce channels, standing/capacity, certification/identity gates, delivery windows, receivables, and repay structure/line capital and energy within 365 days.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `sell_direct`, `sell_spot`, `sign_specialty_contract`, `settle_specialty_contract`, `sign_marketing_contract` | `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `tools/registry/markets.ts` | source-verified |
| Gate parity | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/buyer-standing.ts#getBuyerStanding`, certification/identity gates | engine quote; caller price ignored; `BUYER_SUSPENDED` blocks | source-verified |
| Settlement | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | one cash/receivable posting; NAV reconciles | source-verified |
| Invariants | `engine/state/invariants-extra.ts#assertGreenhouseState`, `state/invariants.ts#assertStateInvariants` | hold after Night/year boundary | source-verified |
| Reference | `README.md:3` | mixed driver unprofitable seeds 1–3 | committed-artifact |

## Trace

- **Exposed / reachable / executed:** all channels wired; standing/certification/delivery gates fail closed before quote.
- **Effective:** grade-table and channel prices engine-derived; no caller inflation.
- **Settled / durable:** one posting; structure/line/graded inventory in NAV after tick/year boundary.
- **Repeatable:** second crop/postharvest cycle mechanically available.
- **Economic:** no protected-cultivation margin published; persona profitability **not established** (GRH-01).

## What works
All-outlet engine pricing, buyer standing, identity gates and once-only posting.

## What is broken or missing
GRH-01 (High) economics evidence; GRH-04 observability gap carried from stage 5.

## How to fix
With operator approval, run a seed-1 two-cycle protected-cultivation season and assert balanced ledger, capital payback and positive NAV; record as runtime-probed.
