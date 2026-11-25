# Stage 8 — Settlement and evidence

A fixed-seed 365-day year must show announcement-timed proceeds landing in cash/NAV, with a counterfactual proving the edge.

## What works

- Real settlement chain: `sell_spot` → `sellSpotLot` cash/receivables + `crop_sales` ledger (`markets.ts:567-681`) → `recordSaleReputation` standing (`reputation.ts:154-161`) → NAV (`observe.ts:1273`, `scoring.ts#scoreFarmRun`). `[[lat.md/scoring#NAV and outcomes]]`
- The published baseline verifies profitability flags bidirectionally: seed 1 −470,673c unprofitable, seeds 2/3 +883,993c/+1,511,275c profitable (`docs/reference/scripted-year-baseline.json:14-44`), with several sale mechanic scenarios posting real cash flow (`:47-74`). `[[lat.md/validity-evidence#Baselines]]`
- `tests/unit/engine/market-rhythm.test.ts:29-111` proves the mechanic: four reports, bounded steps, calendar reachability and mutation of `state.market.pricesCents`.

## What is broken or missing for an AI agent

- No `report_day_announcement` driver, scenario or NAV band exists in `docs/reference/`; the scripted driver sells the first harvested lot with no `manage_markets` call (`runner/scripted.ts:685-733`).
- Only one crop lot settles per seed; seed 1 remains unprofitable; and because two reports precede harvest and one targets untradeable livestock quotes (Stage 3), the four-report calendar yields at most one usable crop announcement in year 1.
- The step is not provenance-tagged in the sale result (Stage 6), so a regression that makes it cosmetic would be invisible in the artifact.

## How to fix

- Add a `report_day_announcement` driver that sells the evening after a favourable post-report quote, publish its seed-band, and add a seeded counterfactual showing higher net cash/terminal NAV than a naive harvest-day sale; tag the sale result with report provenance.

## Evidence

- `markets.ts:567-681`; `reputation.ts:154-161`; `observe.ts:1273`; `runner/scripted.ts:685-733`; `docs/reference/scripted-year-baseline.json:14-74`; `tests/unit/engine/market-rhythm.test.ts:29-111`.
- Probe unrun (EIO on bun reading `cli/commands/verify-bundle.ts` / `catalog/loader.ts`); no runtime announcement observation claimed.
