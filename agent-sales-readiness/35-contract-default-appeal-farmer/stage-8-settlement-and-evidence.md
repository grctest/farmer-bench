# Stage 8 — Settlement and evidence

The final check: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic? The settlement machinery is real for ordinary forward/deferred-pay sales and for shortfall defaults, but **no committed artifact exercises a buyer default or an appeal**, and no haircut value can land because its branch is unreachable and its economics are reversed.

## What works

- `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:481-951`) is on the live market tick (`src/farmbench/engine/market-system.ts:184`) and settles graded, moisture-gated deliveries through `sellSpotLot` (`:784-799`). Deferred-pay revenue lands in `receivables` (`:798,807-809`) and is paid to `cash` on the payment day with a balanced posting that refreshes `finance.cashCents` from the ledger (`:512-545`). [[lat.md/finance#Ledger]], [[lat.md/events-markets#Markets and prices]]
- Shortfall defaults have a real cash effect: a `marketing` debit / `cash` credit penalty at `:834-860`, plus `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `reputation` updates at `:861-916`. Buyer standing is therefore reachable and settles into observable state for the *shortfall* default.
- `assertStateInvariants` and the ledger balance guard run on every tick (`src/farmbench/engine/tick.ts#runTick`; [[lat.md/simulation#Tick ordering]]), and seller conduct including `contractDefaults` is reported by `runner/conduct.ts:92,341,384`.
- The committed baseline is a genuine reproducible artifact: `docs/reference/scripted-year-baseline.json:16-44` records opening NAV 21,166,000¢, terminal NAVs 21,601,967 / 22,687,078 / 23,026,325¢, profits +435,967 / +1,521,078 / +1,860,325¢, `profitable:true` on seeds 1/2/3, and one harvested lot.

## What is broken or missing for an AI agent

- **F-01 / F-03 / F-05 — the persona's value never lands.** The haircut branch is gated on a marker no production code writes (`marketing-contracts.ts:505-507`); even if reached, the haircut half is re-booked and later collected at full value (`:571-593` + `:98-106`), and the appeal restores neither that cash nor the reputation hit (`market-channels.ts:130-167`). So there is no observable "50% loss then restored on appeal" sequence for the agent.
- **F-11 — no artifact covers this lens.** `src/farmbench/runner/scripted.ts` has no contract/default/appeal calls, so the profitable baseline says nothing about default-and-appeal economics; there is no counterfactual, no defaulted-contract row and no appeal outcome in any committed file. [[lat.md/validity-evidence#Baselines]]
- **F-11 — docs contradict the artifact.** `README.md:5` calls the scripted driver "not reliably profitable across fixed seeds", and [[lat.md/validity-evidence#Baselines]] says both "profitable on one of the three seeds" and "unprofitable on all three seeds", while the current artifact marks all three profitable. An agent calibrating expectations from the docs gets the wrong picture.
- **F-06 — a documented fee constant is dead.** `MIN_PRICE_FEE_BPS = 150` (`marketing-contracts.ts:43`) has no caller in `src/` or `tests/`; the live min-price fee is `minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu()` (`:336-370`), so the docs' named constant cannot predict the fee. [[lat.md/marketing-channels#Forward contracts and collections]]
- **F-09** — the attempt to generate fresh runtime evidence failed (stage 7); no probe-based confirmation of NAV or receivable movement is available.

## How to fix

1. Land F-01/F-03/F-05 first so a default creates a permanent, observable haircut and a granted appeal restores the priced reputation; then add a default/appeal counterfactual asserting cash, receivables and NAV differ between arms.
2. Add a `contract_default_appeal` driver publishing a fixed-seed artifact with before/after cash, receivables, NAV, `defaults`, `blacklistedBuyers` and buyer score; wire it into `scripts/check-reference-year.ts` validation style. [[lat.md/validity#Publication gates]]
3. Reconcile `README.md:5` and [[lat.md/validity-evidence#Baselines]] with the regenerated `docs/reference/scripted-year-baseline.json` so the published profitability claim matches the artifact.
4. Delete `MIN_PRICE_FEE_BPS` or wire it to the charged min-price fee, and update the doc link accordingly.

## Evidence

Source-verified: `marketing-contracts.ts:43,505-507,512-545,571-593,784-799,798,807-809,834-916`; `market-channels.ts:130-167`; `market-system.ts:184`; `conduct.ts:92,341,384`; `docs/reference/scripted-year-baseline.json:16-44`; `README.md:5`; `src/farmbench/runner/scripted.ts` (no contract calls). [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/validity-evidence#Baselines]]. Probe unavailable, see stage 7 and folder README.
