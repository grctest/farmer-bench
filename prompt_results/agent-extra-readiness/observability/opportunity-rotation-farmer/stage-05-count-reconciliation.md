# Stage 5 - Count reconciliation

## Contract

Reconcile the documented opportunity count with what the source shows.

## What works (source-verified)

- `lat.md/tools.md:31` says "A bounded `opportunities` list (up to eight,
  capped by `MAX_OBSERVED_OPPORTUNITIES`)".
- `MAX_OBSERVED_OPPORTUNITIES = 8` (`engine/observe.ts:102`) and
  `selectObservedOpportunities` never returns more than eight
  (`observe.ts:647-667`).
- The full catalog has 63 levers (`profit-opportunities.ts:22-737`), all
  published by `get_profit_levers` (`tools/registry/profit-levers.ts:34`;
  `observe.ts:679-699`).

## What is broken or missing

- The prompt's suspected mismatch ("the doc says four while the source uses
  eight") does **not** reproduce in this tree: the doc says eight and the code
  uses eight. No count finding.
- The observed list can be shorter than eight when tool validation drops rows
  (`observe.ts:3641-3655`; `profit-opportunities.ts:1050-1060`, O-05), and the
  observation does not disclose the shortfall.

## Evidence

| Claim | Source |
| --- | --- |
| Doc count = 8 | `tools.md:31` |
| Code cap = 8 | `observe.ts:102,647-667` |
| Catalog count = 63 | `profit-opportunities.ts:22-737` |
| Full-list tool | `profit-levers.ts:34` |

Counts are source-verified; live slice length in a seeded run: **not
re-probed**.
