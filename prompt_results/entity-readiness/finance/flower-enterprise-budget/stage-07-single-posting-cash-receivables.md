# Stage 07 — Single posting of cash and receivables

Verify each sale posts once, reconciles receivables and honours liens at flower outlets. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Posting | ledger.ts `postLedgerEntry` balanced, once per sale | source-verified | live |
| Reconciliation | labor.ts `assertWithholdingReconciled`; state/invariants.ts `assertStateInvariants` | source-verified | enforced |
| Lien | market-channels.ts `lienSaleGuard` at flower outlet | source-verified | live |
| Double sale | a settled graded lot cannot be sold again | source-verified | guarded |

## End-to-end trace

- **Exposed**: all flower sale outlets
- **Reachable**: lien release required
- **Executed**: single ledger post
- **Effective**: receivable/cash correct
- **Observable**: settlement ticket
- **Settled / durable**: survives tick/year
- **Repeatable**: no double count

## Verdict

Fully functional. Finding: none.
