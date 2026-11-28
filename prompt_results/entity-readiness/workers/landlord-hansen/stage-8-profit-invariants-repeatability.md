# Stage 8 — Profit, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Rent/clawback via ledger | `src/farmbench/engine/lease-engine.ts:426-552,1293-1355`; `ledger.ts#postLedgerEntry` | source-verified |
| Named standing in NAV | `src/farmbench/engine/scoring.ts:426` | source-verified |
| Duplicate lease/missing installment rejected | `src/farmbench/engine/state/invariants.ts:1147-1203` | source-verified |
| 365-day clock | `src/farmbench/core/calendar.ts` | source-verified |

## Complete trace

- Source supports persisted named-lessor standing and lease continuity; second season starts from stored id/score (`landlordReputationKey`).
- No fixed-seed 365-day run executed (no authorization): terminal reachability and economic viability unproven.

## §3 specific checks

- Technical support: partial. Economic viability: not established.

## Findings raised here

- LH-01 (High), LH-02 (Medium).
