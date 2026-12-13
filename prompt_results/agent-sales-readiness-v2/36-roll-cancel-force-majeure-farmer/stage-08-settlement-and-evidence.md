# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash:** roll fees (`src/farmbench/tools/registry/advanced-systems.ts:1391-1408`), cancel spread and fees (`:1723-1775`), and force-majeure reconciliation (`src/farmbench/engine/marketing-contracts.ts:1022-1081`) all post real ledger entries.
- **Receivables:** a cancelled or relieved contract does not create a receivable; the deferred-payment receivable belongs to the delivery path (`marketing-contracts.ts:840-921`). The relief fee is cash, not a payable.
- **NAV:** cash and receivables feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`), so these postings move NAV.
- **Standing:** roll/cancel/relief do not change buyer standing; the delivery and shortfall paths do (`marketing-contracts.ts:1373-1451`).

## What is broken or missing for an agent

### R36-07 - No 365-day evidence

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`) has no roll/cancel/force-majeure scenario.
- Unit tests cover the three tools (`tests/unit/engine/enh-slice-09.test.ts:340-400`, `tests/unit/engine/enh-slice-09b.test.ts:370-430`, `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:216-300`, `tests/unit/w4-marketing.test.ts:60-130`) but were not run in this batch.
- The full-season behaviour is therefore **not re-probed**; the source argument is in the stage documents.

### Open defects affecting the value that lands

- A roll can destroy a paid min-price floor (R36-01) and re-prices at spot rather than the delivery-day quote (R36-02).
- One permanent force-majeure filing covers the run (R36-04), and its fee may never post if the season ends first (R36-05).
- HTA/basis lock fee bands are quoted but not charged (R36-06).

## How to fix

- Preserve the min-price floor on roll and price the deferred delivery from the term structure (R36-01, R36-02).
- Scope and expire the force-majeure filing, and post or accrue its fee at claim time (R36-04, R36-05).
- Charge or remove the lock fees (R36-06).
- Add the `--seed 1` probe described in [stage-07-dispatcher-probe.md](stage-07-dispatcher-probe.md) as a reference scenario.

## Evidence

- Source symbols: `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `computeNav`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).
