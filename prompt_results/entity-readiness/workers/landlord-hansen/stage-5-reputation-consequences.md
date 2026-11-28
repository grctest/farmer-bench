# Stage 5 — Reputation consequences

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordCommunityReputation` key form | `src/farmbench/engine/reputation.ts:341-348` | source-verified |
| `landlordReputationKey` for lease → landlordId | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| Lease conduct moves named standing | `src/farmbench/engine/lease-shared.ts:21-32`; `lease-engine.ts:1189+` | source-verified |
| Later lease/NAV reads use update | `community.ts:1468`; `scoring.ts:426` | source-verified |

## Complete trace

- Renewal and renegotiation write named-lessor standing; NAV reads it; later lease decisions use it.
- Negotiation does not (LH-01), but the reputation consequence path itself is correct.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Right key recorded — yes. Later interaction reads update — yes in lease/NAV.

## Findings raised here

- LH-01 (High) (partial read path).
