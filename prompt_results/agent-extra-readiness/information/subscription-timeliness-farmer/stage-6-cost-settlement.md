# Stage 6 — Cost settlement

Is the visit cost a real cash debit and not merely displayed?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Prepaid subscription cost debited | Yes | `payCash` `src/farmbench/tools/registry/info-economy.ts:522-526`
| Visit fee debited when uncovered | Yes | `postLedgerEntry` `src/farmbench/tools/registry/info-advice.ts:626-645`
| Visit fee waived when covered | Yes | `visitCostCents` 0 → ledger unchanged `info-advice.ts:445-450,626-628`
| Cash checked before fee | Yes | `info-advice.ts:487-496`
| Zero-cost read allowed with negative cash | Yes | fee check gated on `visitCostCents > 0`

## Trace

- Tool/schema: `subscribe`, `get_advice`.
- Handler: ledger debit to `professional_fees`.
- Ledger/NAV: cash reduced via `accountBalanceCents`.
- Evidence class: source-verified.

Verdict: Stage functional. The waiver is a real settlement change, not a display-only label.
