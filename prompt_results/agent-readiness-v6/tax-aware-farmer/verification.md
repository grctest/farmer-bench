# Verification - tax-aware-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `file_tax_return` is day-300 gated and once per crop year | source-verified |
| Caller expensing/cost values are validated then echoed as `ignoredArgs` | source-verified |
| Purchase basis is recorded on acquisition and depreciated at Night | source-verified |
| `propertyTaxNight` runs from `createFinanceSystem` | source-verified |
| `closePeriod` and statement helpers have live callers | source-verified |
| Asset and land sale gains are posted at Night | source-verified |

## Not proved

- Dispatcher success of each finance action (runtime).
- Tax savings from election timing on any seed.
- That the agent's election can change the computed deduction (it cannot today).

## Minimal probe (if later authorized)

Seed 1, realism ruleset: buy the same machine on two runs and file with two different supported elections; compare tax due and `ignoredArgs`. Then compare terminal NAV of an election-timed season against a naive filing.
