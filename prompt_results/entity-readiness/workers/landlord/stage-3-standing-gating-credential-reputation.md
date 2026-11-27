# Stage 3 — Standing as gating credential

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_reputation` score/band/defaults/violations | `src/farmbench/tools/registry/community.ts:289-352` | source-verified |
| State-derived price/terms multipliers | `src/farmbench/engine/reputation.ts:96-114` | source-verified |
| `landlordReputationKey` resolves first lease lessor | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| NAV prices named key | `src/farmbench/engine/scoring.ts:424-429` | source-verified |

## Complete trace

- `adjustReputation` clamps 0..100 with reason/day; caller `relationshipScore` is an ignored arg (`advanced-systems.ts:393-395`).
- `buildObservation` publishes reputation rows (`engine/observe.ts:1820-1824`).
- `scoreFarmRun` adds `(landlordScore-50)*STANDING_CENTS_PER_POINT` using `landlordReputationKey(state)`.
- No caller-supplied score/band accepted.

## §3 specific checks

- Standing is bounded and persisted; both generic and named keys are seeded (`scenario.ts:589-593`).
- Negotiation reads generic `COUNTERPARTY.landlord` (`advanced-systems.ts:384`) while NAV/leases read named key — LD-01.
- Unknown ids fall back to neutral 50 rather than a caller value.

## Findings raised here

- LD-01 (High)
