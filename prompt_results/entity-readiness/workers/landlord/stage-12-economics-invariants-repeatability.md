# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Rent/clawback/crop-share post via `postLedgerEntry` | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `lease-engine.ts:426-552,1293-1355` | source-verified |
| Standing scored into NAV | `src/farmbench/engine/scoring.ts:400-428` | source-verified |
| Duplicate leases / missing installments rejected | `src/farmbench/engine/state/invariants.ts:1147-1203` | source-verified |
| 365-day phase clock | `src/farmbench/core/calendar.ts`, `engine/clock.ts` | source-verified |
| `scoreFarmRun` entry point | `src/farmbench/engine/scoring.ts:968` | source-verified |

## Complete trace

- Source shows balanced postings and invariant guards for a single cycle; a second lease cycle would start from persisted standing via `landlordReputationKey`.
- Guard paths fail safely in source, but no fixed-seed 365-day run was executed (no operator authorization), so terminal-state reachability and economic viability are unproven.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Technical support: partial — structural enablers present, degraded clawback/negotiation root.
- Economic viability: not established; do not infer from scripted reference or one seed.

## Findings raised here

- LD-01, LD-03, LD-04 (economic consequences unverified at runtime).
