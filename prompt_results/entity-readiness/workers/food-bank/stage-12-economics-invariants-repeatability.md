# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Donation postings / NAV neutralization | `src/farmbench/tools/registry/community.ts:218-267`; `engine/scoring.ts:400-422` | source-verified |
| Invariant on intake receipts | `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` | source-verified |
| 365-day clock and `scoreFarmRun` | `src/farmbench/core/calendar.ts`; `engine/scoring.ts:968` | source-verified |

## Complete trace

- Source supports a bounded product donation cycle with replay guard and NAV neutralization; a second cycle resets intake at Night.
- No fixed-seed 365-day run executed (no authorization): terminal reachability and economic viability unproven; forgone sale revenue is not a cash loss in the model.

## §3 specific checks

- Technical support: partial. Economic viability: not established.

## Findings raised here

- FB-01, FB-02 (economic boundary unverified at runtime).
