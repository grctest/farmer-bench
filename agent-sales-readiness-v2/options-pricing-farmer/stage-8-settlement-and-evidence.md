# Stage 8 — Settlement and evidence

The terminal question is whether an option's premium, mark and margin call land in cash, receivables, NAV or buyer standing over a fixed-seed year. In source they do: open posts premium/margin, night marking and margin calls post cash, auto-settle and explicit settle post realized cash and release margin, and NAV carries the margin asset. The committed artifact confirms the named mechanic scenario completes with positive cash flow, but no fixed seed is profitable and the published prose drifts from the artifact.

## What works

- `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:54-402`, wired at `finance-system.ts:113`) auto-settles expired options at the engine close: `settleOptionPosition` (`:81-87`), `optionSettlementCashFlowCents` (`:88`), ledger postings (`:89-126`) and a refreshed `finance.cashCents` (`:378-386`). [[lat.md/finance-night#Night finance]]
- Explicit `settle_option` posts the same flows (`src/farmbench/tools/registry/advanced-systems.ts:802-867`) with margin release debited back to `cash`.
- `docs/reference/scripted-year-baseline.json` records `futures_options_settlement` with `outcome: completed` and a positive `targetValueFlowCents` (asserted by `tests/unit/runner/p0-driver-evidence.test.ts:63-70`); its `profitCents` is −3, consistent with a short mechanic probe rather than a full-year strategy.
- The full-year baseline records positive cash flow on seeds 2/3 and a modest loss on seed 1: profitCents −470,673 / +883,993 / +1,511,275, with `profitable` flags true only for 2 and 3. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-06:** no fixed seed shows a profitable option-driven year. The scripted driver opens one long option and exercises it (`scripted.ts:1057-1067`), but there is no option-weighted strategy scenario or per-lens NAV counterfactual proving premium/marks/margin calls move the score band.
- Documentation drift: `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 cents, while the committed artifact says −470,673 / +883,993 / +1,511,275; an agent reading docs cannot reconcile the published score with the artifact.
- The mechanic scenario's tiny −3-cent result gives no signal about whether an options strategy is economically meaningful at scale.

## How to fix

- Add an option-aware counterfactual (long vs short vs no-option) with a published NAV/profit band and assert the premium and margin-call deltas reach cash in the artifact.
- Regenerate `README.md`, `CHANGELOG.md` and [[lat.md/validity-evidence#Baselines]] from `docs/reference/scripted-year-baseline.json` so prose and artifact agree, and keep `scripts/check-reference-year.ts` as the single source.

## Evidence

Source-verified: `financial-lifecycle.ts:54-402`; `finance-system.ts:113`; `advanced-systems.ts:802-867`; `scripted.ts:1057-1067`; `docs/reference/scripted-year-baseline.json`; `tests/unit/runner/p0-driver-evidence.test.ts:63-70`; `README.md:3`. Runtime seed-1 probe unavailable (EIO), see folder README.
