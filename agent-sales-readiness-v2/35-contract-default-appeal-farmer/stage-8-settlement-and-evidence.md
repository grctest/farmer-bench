# Stage 8 — Settlement and evidence

The agent wants proof that a fixed-seed 365-day year lands the default haircut and appeal value in cash, receivables, NAV or buyer standing. **Partly ready:** the settlement and appeal mechanics post real cash and reputation changes, but no committed artifact exercises the cascade and the prose baseline disagrees with the JSON.

## What works

- Default settlement posts a balanced reduced cash receipt and writes off the haircut (`src/farmbench/engine/marketing-contracts.ts:740-771,875-886`); shortfall defaults post a real `accounts_payable` buyback (`:1086-1129`). [[lat.md/finance#Ledger]]
- Appeals post a 25,000¢ filing fee, adjust standing, clear markers and restore reputation (`src/farmbench/tools/registry/market-channels.ts:96,141-161,200-202`). [[lat.md/community-welfare#Counterparty reputation]]
- The committed baseline records completed 365-day runs with bidirectionally checked `profitable` flags (`docs/reference/scripted-year-baseline.json`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-04:** `src/farmbench/runner/scripted.ts` makes no contract, default or appeal calls, and the JSON `mechanicScenarios` list has no default/appeal row — no published cash, receivable, NAV, `defaults` or buyer-score delta for this persona.
- **F-05:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275.

## How to fix

1. Add a `contract_default_appeal` driver and a committed before/after artifact (cash, receivables, NAV, `defaults`, `blacklistedBuyers`, buyer score) with a granted-vs-denied counterfactual. [[lat.md/validity#Publication gates]]
2. Reconcile the prose baseline with the artifact and assert agreement in `scripts/check-reference-year.ts`.

## Evidence

Source-verified: `marketing-contracts.ts:740-771,875-886,1086-1129`; `market-channels.ts:96,141-161,200-202`; `scripted.ts:721-725`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Fixed-seed probe unavailable (F-06). [[lat.md/agent-readiness#Sales and valuation prompts]]
