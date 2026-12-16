# Gate 9 — Settled and durable (cover_mix)

Verdict: **Pass (source-derived; not re-probed).**

- The service credit is a ledger posting under a memo key; `soilServiceCreditCents` deduplicates by memo (`src/farmbench/engine/scoring.ts:1157-1174`), so a replay or duplicate termination cannot double-post it.
- Termination N and residue are written once through `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:427`) into persisted soil state.
- Standard postings use `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); seed/labour costs are order-keyed, so replay cannot double-charge.
- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) checks daily totals and ledger balance; canonical hashing (`src/farmbench/core/canonical.ts`) makes replay deterministic.
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`).

Evidence: source-verified.
