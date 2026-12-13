# Stage 8 - Evidence and settlement

Lens: does a fixed-seed year plus the ledger harnesses show balance and immutability holding in
cash and state, or is the guarantee cosmetic?

## Evidence available (no runtime probe)

**Double-entry: holds.**

- Source: `postLedgerEntry` validates and asserts balance on every posting
  (`src/farmbench/engine/ledger.ts:255`, `604-623`).
- Invariants: `assertLedgerBalanced` runs on every validated tick
  (`src/farmbench/engine/state/invariants.ts:1138`) and cash reconciles to the ledger
  (`:1139-1141`).
- Tests: `tests/unit/engine/ledger.test.ts:68-`; `tests/property/engine/ledger.test.ts:68`
  (accepted posting streams balance and reconcile) and `:100-140` (period close clears P&L
  into retained earnings, cash unchanged, still reconciled).

**Closed-period immutability: does not hold at the tool layer.**

- The helper-level test (`tests/unit/engine/ledger.test.ts:57-66`) is green because it calls
  `closePeriod` + `postLedgerEntry` directly.
- The only live closer discards the seal (`finance-tax.ts:397`), and no test invokes the
  `close_period` tool (LED-05). The green helper test is therefore not evidence for the
  agent-facing guarantee.

## Settlement

The ledger primitive is sound and enforced; the product-level "closed period" is a marker, not
a seal. The lens's guarantee is cosmetic at the tool surface and real only below it.

**Runtime not re-probed.** No fixed-seed season was run in this re-run; the `--seed 1`
evidence stage is answered from source and committed tests.
