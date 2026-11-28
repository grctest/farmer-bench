# Stage 7 — Ledger reconciliation

## Contract

Cash and `other_income` must move exactly once for the record.

## Implementation and live-caller chain

Each successful path posts one `cash`/`other_income` pair (`advanced-systems.ts` via ledger; `ecosystem-markets.ts:503-515`; `financial-lifecycle.ts:262-278`). `assertStateInvariants` → `assertLedger:1001` enforces cash equality at boundaries.

## Evidence

- **runtime-probed:** one posting and one cash delta per path; hub coherence source-verified.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
