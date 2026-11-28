# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Handling/shrink/dock/grade post via ledger | `src/farmbench/engine/elevator.ts:53,871-935`; `engine/ledger.ts#postLedgerEntry` | source-verified |
| Buyer standing priced in NAV | `src/farmbench/engine/scoring.ts:400-428` | source-verified |
| Duplicate ticket rejected | `src/farmbench/engine/state/invariants.ts:553-584` | source-verified |
| 365-day clock and `scoreFarmRun` | `src/farmbench/core/calendar.ts`; `engine/scoring.ts:968` | source-verified |

## Complete trace

- Source supports balanced postings and replay guards for one sale cycle; a second cycle would reuse persisted standing and slot state.
- No fixed-seed 365-day run executed (no authorization): terminal-state reachability and economic viability unproven; do not infer from scripted reference.

## §3 specific checks

- Technical support: partial. Economic viability: not established.

## Findings raised here

- EL-02, EL-03, EL-04 (economic impact unverified at runtime).
