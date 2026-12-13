# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional.** Guard paths fail safely and state persists, but there is no dedicated verification invariant and the year semantics are inconsistent.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Generic state/ledger invariants run | `state/invariants.ts` ledger checks; `assertLedgerBalanced` | source-verified |
| No verification-specific assertion | grep of `state/invariants*.ts`: none for outcomes/credit |
| Wrong-phase path fails safely | `verify_field` phase `M/A/E`; dispatcher phase gate | source-verified |
| Low-condition/low-skill/wet-bin/missing-evidence paths fail closed | reasons in `evaluateVerificationCheck`; no credit | source-verified |
| Outcomes survive `runTick` | ordinary state | source-verified |
| Outcomes are bounded across a long run | 200-record slice | source-verified |
| Credit has no year-boundary reset | VER-04 | source-verified |
| 365-day run reaches terminal state | not run | not re-probed |

## Trace

`runTick` -> handler mutations -> invariant gate -> snapshot. Verification state is part of `ExtendedSystemsState`.

## Notes

- No money mint or state corruption was found; the gaps are the dead check kind, the unrecoverable issue and the per-day idempotency.
- A fixed-seed 365-day run remains the outstanding proof.
