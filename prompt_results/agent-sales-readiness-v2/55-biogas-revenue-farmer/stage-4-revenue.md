# Stage 4 — Revenue

Biogas revenue is real cash: a flat 1,000,000c annual payment plus a herd-scaled digestate inventory value, both posted through balanced ledger entries with a once-per-year stamp. The economics were rebalanced since v1 so a one-season build is NAV-positive.

## What works

- `settleBiogasRevenue` (`src/farmbench/engine/diversified-enterprises.ts:926-1010`) returns `PRECONDITION_FAILED` with `enablingTool: 'build_digester'` if no digester exists (`:931-939`) and `ALREADY_SETTLED` if the current year was already settled (`:940-942`). [[lat.md/tool-domains#Result codes]]
- It posts `cash` debit / `other_income` credit of `digester.annualRevenueCents` (`:946-962`), plus the digestate inventory posting (`:963-979`), and recomputes `finance.cashCents` (`:997-1000`).
- `revenueCents` in result data includes both cash and coproduct value (`:983`), and `get_enterprise_status` exposes per-digester `annualRevenueCents`.
- `digesterNavDeltaCents()` = 1,000,000 + 1,200,000 − 2,000,000 = +200,000 (`diversified-enterprises.ts:826-833`), so the one-season play no longer destroys NAV as in v1.

## What is broken or missing for an AI agent

- **F-01:** the 1,000,000c payment is flat and herd-independent; the return figure mixes cash with a non-cash coproduct, so an agent reading `revenueCents` may overstate cash by the digestate value.
- **F-07:** docs omit the rebalanced constants and the digestate inventory seam, so the payback cannot be modelled from [[lat.md/enterprise-economics#Diversified enterprises]] alone.
- **F-09:** the committed biogas scenario is profitable (+204,150) but scenario-local; the top-level reference year is unprofitable on seed 1.

## How to fix

1. Split result data into `cashRevenueCents` and `coproductValueCents`, and either scale biogas cash with feedstock or document it as flat.
2. Update the docs with current source symbols and values.
3. Publish the payback/NAV delta in the scenario baseline.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:826-833,926-1010`; `src/farmbench/tools/registry/diversification.ts:270-293,337-364`; `docs/reference/scripted-year-baseline.json` (`energy_biogas_ecosystem_credits`); [[lat.md/validity-evidence#Baselines]] Probe unavailable (EIO), see F-10.
