# Stage 8 — Settlement and evidence

The agent wants proof that a fixed-seed 365-day year lands contract-variant value in cash, receivables, NAV or buyer standing. **Partly ready:** contract settlement is real when invoked, but the reference artifact never signs a contract and the prose baseline no longer matches the JSON.

## What works

- `settleDueForwardContracts` is on the live night/every-phase path (`src/farmbench/engine/market-system.ts:247`) and posts graded cash/receivables, fees and shortfall payables with balanced ledger entries (`src/farmbench/engine/marketing-contracts.ts:713-1248`). [[lat.md/finance#Ledger]]
- The committed baseline records completed 365-day runs with bidirectionally checked `profitable` flags (`docs/reference/scripted-year-baseline.json`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-04:** `src/farmbench/runner/scripted.ts` contains no `sign_marketing_contract` or `price_hta` call (`:721-725` sells via `sell_spot`), and the JSON `mechanicScenarios` list has no contract row — no per-variant premium, floor, basis, grade or shortfall NAV evidence exists.
- **F-06:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275.

## How to fix

1. Add a `contract_variants_year` driver signing one of each variant and commit `docs/reference/contract-variants-baseline.json` with per-variant `settlementCents`, account, `receivableCents`, standing and terminal NAV, plus one-at-a-time golden deltas. [[lat.md/validity#Publication gates]]
2. Reconcile the prose baseline with the artifact and assert agreement in `scripts/check-reference-year.ts`.

## Evidence

Source-verified: `market-system.ts:247`; `marketing-contracts.ts:713-1248`; `scripted.ts:721-725`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Fixed-seed probe unavailable (F-07). [[lat.md/agent-readiness#Sales and valuation prompts]]
