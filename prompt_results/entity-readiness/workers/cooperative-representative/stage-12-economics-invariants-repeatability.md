# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Evidence: source-verified for structure; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Patronage/equity/calls post via ledger | `src/farmbench/tools/registry/community.ts:593-634`; `engine/coop-system.ts#settleDueCoopCapitalCalls` | source-verified |
| Equity valued in NAV | `src/farmbench/engine/coop.ts#coopEquityFromState`; `engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants reject duplicate equity/standing corruption | `lat.md/community-welfare.md:31`; `engine/state/invariants.ts` | source-verified |
| 365-day clock | `src/farmbench/core/calendar.ts` | source-verified |

## Complete trace

- Source supports one delivery/call cycle with balanced postings and persisted equity; a second season would start from persisted standing/equity.
- No fixed-seed 365-day run executed (no authorization): terminal-state reachability and economic viability are unproven; do not infer from scripted reference.

## §3 specific checks

- Technical support: partial. Economic viability: not established.

## Findings raised here

- CR-01, CR-02 (economic consequence unverified at runtime).
