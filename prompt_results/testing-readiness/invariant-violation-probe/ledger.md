# Ledger invariants

Double-entry structure is guarded; plausibility of amounts is deliberately left to the pricing seams.

- **S** `src/farmbench/engine/ledger.ts#assertLedgerBalanced` checks balance, sign, duplicate accounts, safe integers and account-total overflow; `src/farmbench/core/money.ts`/`units.ts` add safe-integer bounds. `lat.md/finance.md#Ledger` documents the structural contract.
- **S** no global amount cap exists — by design, because legitimate settlements can be large. Per-path caps are enforced near pricing helpers (for example `validity/engine-exploits.ts`, insurance and fair-price paths), so a balanced but implausible posting is not a ledger defect.
- **R** no unbalanced posting probe was executed in this pass; the ledger guard is source-verified. A malformed probe shape (`ledger.entries.push`) failed in the probe harness itself and is not reported as a gate result.
- **S** `src/farmbench/engine/facade.ts#endPhase` only validates at Night unless `validateAlways` (`:305`), so a morning posting anomaly could persist until the Night close depending on the system path (related to IP-4).

Verdict: the ledger guard is structural and correct; keep amount plausibility at the pricing edge rather than in the hub.
