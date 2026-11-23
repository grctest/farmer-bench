# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows any curve or carry value landing in cash, receivables, NAV or buyer standing. Margin release and P&L do post real ledger entries, but there is no curve to land: expiry is never read, no driver opens a futures position, NAV has no margin bucket, and every committed reference seed is unprofitable.

## What works

- Futures settlement is real, not notice-only: `buy_futures` posts the margin debit/credit and rewrites `cashCents` from the ledger (`src/farmbench/tools/registry/markets.ts:1253-1277`); `close_position` posts P&L through `futuresSettlementEntries` and removes the position (`:1321-1354`); nightly `enforceFuturesMaintenance` does the same for forced liquidations and emits a `MARGIN_LIQUIDATION` notice (`src/farmbench/engine/market-system.ts:758-812`).
- `futuresSettlementEntries` (`market-system.ts:709-751`) is balanced for gains (`other_income` credit), losses within margin (`marketing` debit) and losses beyond margin (`accounts_payable` credit), so an adverse hedge cannot crash the ledger. [[lat.md/events-markets#Contracts and futures]]
- The market system is live in the standard tick set: `createMarketSystem` (`market-system.ts:102-105`) is assembled by `createStandardSystems` (`src/farmbench/engine/systems.ts:176`) and runs the maintenance check each night (`:184-188`). [[lat.md/simulation#Tick ordering]]
- Buyer standing can change price through `counterpartySalePriceCents` / `reputationPriceMultiplier` (`market-system.ts:819-833`), but no futures tool touches reputation, so this path is unrelated to the curve (F-02).

## What is broken or missing for an AI agent

- **No curve/carry value can reach any settlement bucket (F-09).** `futuresSettlementEntries` receives only `marginCents` and `pnlCents` (`market-system.ts:709-712`); there is no expiry, spread or carry input. P&L is `(spot_at_close − spot_at_entry) × qty × side` (`registry/markets.ts:1313-1320`), a directional spot bet. No code credits a term premium to `cash`, `receivables`, NAV or buyer reputation.
- **NAV cannot even see margin.** Raw NAV buckets at `src/farmbench/engine/scoring.ts:205-238` (used by `scoreFarmRun:436`) include cash, inventory, machinery, structures, livestock, apiary, growing, perennial, land, receivables, prepaid, coop equity, automation, sensors, water rights and debt — no futures or `margin` bucket. `margin` is a ledger asset (`src/farmbench/engine/ledger.ts:57`) that is never added to NAV, so an open hedge reduces cash without a matching NAV line.
- **No futures-aware driver or artifact.** The scripted driver (`src/farmbench/runner/scripted.ts`) calls `sell_spot` (`:590`) but never `buy_futures`/`close_position`. `docs/reference/scripted-year-baseline.json:1-46` therefore contains no futures line item and cannot evidence curve value. The single `--seed 1` probe likewise opened no futures (F-11).
- **All fixed seeds lose money.** `docs/reference/scripted-year-baseline.json:16-44` records profit cents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), `profitable:false` throughout; [[lat.md/validity-evidence#Baselines]]. Even a perfect curve play could not be scored, because there is no curve to realize and no profitability floor.

## How to fix

- After Stages 2–6 land, add a `futures`/`margin` NAV bucket in `rawNavSums`/`assembleNav` (`scoring.ts:205-238,247-264`) or explicitly mark margin as a reconciled offset, so open hedges are not scored as pure cash loss.
- Add a seeded `futures_curve_year` lifecycle driver / scenario that opens a near contract, rolls to a deferred one, and reports realized spread net of fees; publish its score band in `docs/reference/` and add a counterfactual asserting higher cash/NAV than a no-hedge arm on seed 1. [[lat.md/validity#Exploits, metamorphic, and counterfactual]], [[lat.md/agent-readiness#Sales and valuation prompts]]
- Enforce a published profitability floor once fixed-cost/yield calibration is available, and regenerate `docs/reference/scripted-year-baseline.json` through `scripts/reference-year.ts` (the committed artifact passes `allFields:true` via `scripts/reference-year-common.ts:38-46`, which the plain CLI probe does not).

## Evidence

- Source-verified: `registry/markets.ts:1253-1277,1321-1354`; `market-system.ts:709-751,758-812,102-105,184-188`; `systems.ts:176`; `scoring.ts:205-238,247-264,436`; `ledger.ts:57`; `scripted.ts:590`; `docs/reference/scripted-year-baseline.json:1-46`; `scripts/reference-year-common.ts:38-46`.
- Wiki links: [[lat.md/events-markets#Contracts and futures]], [[lat.md/simulation#Tick ordering]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Exploits, metamorphic, and counterfactual]], [[lat.md/agent-readiness#Sales and valuation prompts]].
- Probe: one `bun run farmbench run --driver scripted_farm_year --seed 1` ran on `node_modules/.bin/bun` (no `EIO`), returning `ticks: 1460`, `navCents: 18,909,506`, `profitCents: -7,676,494`, `profitable: false`, with NAV buckets containing no cash/futures/receivables line. It differs from the committed seed-1 artifact because the CLI path does not pass `allFields:true`; this is documented in F-11 and is not treated as evidence of a curve.
