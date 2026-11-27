# Stage 8 — Settlement and evidence

The lens asks whether fees, buybacks and relief actually reach cash, receivables, NAV or buyer standing in a fixed-seed year. Roll and cancel cash postings are real in code; relief is status-only; and the committed artifact contains no evidence for any of the three actions.

## What works

- Roll fee: `advanced-systems.ts:957-974` posts a balanced `marketing`/`cash` entry and recomputes `finance.cashCents`; cancel net posts a balanced gain or cost at `:1088-1128` and recomputes cash at `:1144-1147`. These are real ledger mutations, not notices.
- `postLedgerEntry` is the single authoritative posting primitive (`src/farmbench/engine/ledger.ts`), and `applyEffects`/`accountBalanceCents` keep `finance.cashCents` consistent with the ledger. Scoring reads cash into NAV (`src/farmbench/engine/scoring.ts:404,490-511`), so roll/cancel fees lower NAV by the published amount.
- Night re-settlement ignores non-open contracts (`marketing-contracts.ts:904-911`), so a rolled, cancelled or relieved contract does not pay twice.
- Force-majeure Night waivers read the same `state.forceMajeure` (compliance.ts:388-392; `finance/tax-audit-night.ts:31,77,94`), so a real filing has downstream effects on penalty deadlines even though it posts no cash.

## What is broken or missing for an AI agent

- Granted relief posts no cash/receivable and makes no NAV reconciliation: the grant branch only replaces contract terms and appends a notice (`advanced-systems.ts:1233-1265`). The persona's "verify the claim gate changes the outcome" is only observable as a status string.
- There is no committed fixed-seed artifact for this tech tree. `docs/reference/scripted-year-baseline.json:47-334` lists mechanic scenarios `pulse_grain_sale`, `limit_order_fill`, `futures_options_settlement`, `grade_moisture_settlement`, `specialty_ip_malting_sale`, … — none is roll/cancel/relief. `src/farmbench/runner/scripted.ts` invokes only `sell_spot` for grain (`:721,1019,1093,1117`).
- The committed year records seed 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents with `profitable:false/true/true` (`scripted-year-baseline.json:14-44`), while root `README.md:3` still quotes −478,835 / +945,707 / +1,469,650 — an agent grounding on the README misjudges the baseline. [[lat.md/validity-evidence#Baselines]]
- No counterfactual isolates the fee: `src/farmbench/validity/counterfactual.ts` and `scripts/check-reference-year.ts` check NAV/profit/lots/hashes but not fee debits.

## How to fix

1. Add a `roll_cancel_relief` driver that signs, rolls, cancels and files a claim on seed 1 and commits before/after cash, ledger entries, contract statuses, standing and terminal NAV.
2. Extend `scripts/check-reference-year.ts` to verify those deltas and add a counterfactual proving the published fee leaves cash.
3. Reconcile `README.md:3` with the regenerated artifact. [[lat.md/validity#Validity#Publication gates]]

## Evidence

`advanced-systems.ts:957-974,1088-1128,1233-1265`; `marketing-contracts.ts:904-911`; `scoring.ts:404,490-511`; `docs/reference/scripted-year-baseline.json:14-44,47-334`; `src/farmbench/runner/scripted.ts:721,1019,1093,1117`; `README.md:3`. Source/artifact-verified; three EIO-blocked probes. [[lat.md/validity-evidence#Baselines]]
