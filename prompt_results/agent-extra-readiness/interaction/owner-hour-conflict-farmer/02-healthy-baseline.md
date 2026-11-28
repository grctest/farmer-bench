# Stage 2 — Healthy baseline

Under seed 1, does `record_ancillary_income` post real cash rather than a displayed figure?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: capped calls settle real cash/receivables; a healthy owner books income.

## Source-verified

- `src/farmbench/tools/registry/finance.ts#record_ancillary_income:1959-1968` gates wage-only calls on `ownerAvailableFromState(state)`; a healthy owner passes. **[source-verified]**
- Settlement path `:2229-2306` posts `custom_work`/`cash` ledger lines via `postLedgerEntry` and updates `finance.cashCents` from the ledger cash balance. **[source-verified]**

## Verdict

**Works.** Healthy off-farm wage calls move real cash. No full dispatcher transcript captured (`bun` unavailable).
