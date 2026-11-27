# Stage 8 — Settlement and evidence

The final test is whether florist premium net of labour lands in cash, receivables, NAV or buyer standing across a full year. Settlement is real for the analogue channels; no flower lot or flower counterfactual is attested.

## What works

- `sellSpotLot` (`markets.ts:663` onward) posts a balanced `cash`/`inventory`/sales ledger entry and debits the lot; `sell_direct` calls it at `market-channels.ts:790-800` and then posts labour (`803-828`) and standing (`829-857`) and reputation (`:858`). For an ordinary crop the handler returns `revenueCents` from `sale.revenueCents` (`:888`).
- `scoreFarmRun` folds cash/receivables/inventory into NAV, and `buildObservation.finance.navCents` publishes an operator-visible NAV snapshot (`observe.ts:2458-2468`).
- The committed artifact verifies 365-day runs with balanced-ledger mechanic scenarios and bidirectionally checked `profitable` flags (`lat.md/validity-evidence.md:11`, `scripts/check-reference-year.ts`).
- 113 fixed-seed counterfactuals are published, including the nearest analogues `38-direct-channel-farmer`, `39-specialty-contract-farmer`, `20-honey-grade-buyer-bands-farmer` and `41-value-added-goods-farmer` (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`; `lifecycle-drivers-environmental.ts:1454-1458`).

## What is broken or missing for an AI agent

- No `lensCounterfactuals` entry has `florist`, `flower`, `bunch`, `bouquet` or `oilseed` in its id; the 113 published deltas prove the analogue seams, not this one.
- No seed-1 flower sale can be attempted: `UNKNOWN_CHANNEL` fires at `market-channels.ts:343-349` before any ledger write, so the "non-zero cash or receivable effect with matching inventory debit" success criterion cannot be demonstrated.
- The committed artifact reports seed 1/2/3 profit **−20,105,289 / −26,548,381 / −13,077,812 cents**, all `profitable: false`, while root `README.md:3` quotes **−2,103,118 / −2,968,792 / +431,722**. The prose is stale (F-10); an agent reading the README would mis-grade the season.
- Even on the analogue path, standing is applied twice (`market-channels.ts:760` and `:774`), so a measured florist premium could not be attributed to one term.

## How to fix

1. Add a `59-florist-direct-bunch-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) with a bunch-lot transform and a priced seam at `sell_direct`, then regenerate `docs/reference/scripted-year-baseline.json`.
2. Regenerate root `README.md:3` profit prose from the committed artifact so the figures match.
3. After F-01 is fixed, record a seed-1 `sell_direct` probe with before/after `cashCents`, `inventory` quantity and `counterpartyStanding` for the florist channel.

## Evidence

- `src/farmbench/tools/registry/market-channels.ts:790-858,888`; `engine/markets.ts:663`; `engine/observe.ts:2458-2468`; `docs/reference/scripted-year-baseline.json` (`attempts`, `lensCounterfactuals`); `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (fixed seed 1; second seed 3 for direction stability). Observed ledger delta: **not captured** — `bun` unavailable (F-09); artifact figures quoted above are from the committed JSON, not a fresh run. [[lat.md/validity-evidence#Baselines]]
