# Stage 3 — Standing as the gating credential, and reputation

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Bounded 0..100 score, default 50 | `src/farmbench/engine/reputation.ts:71,83-85,393-400` | source-verified |
| `adjustReputation` clamps, no caller score | `src/farmbench/engine/reputation.ts:199-242` | source-verified |
| `landlordReputationKey` resolves named lessor | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| `get_reputation` reports landlord score | `src/farmbench/tools/registry/community.ts:289-353` | source-verified |
| Standing priced into NAV | `src/farmbench/engine/scoring.ts:400-428` | source-verified |

## Complete trace

- `get_reputation(key)` returns persisted record; `adjustReputation` is the only writer and clamps deltas; caller `relationshipScore` is ignored and listed in `ignoredArgs` (`advanced-systems.ts:393-395`).
- Lease renewal/renegotiation read `landlordReputationKey`; `open_negotiation` reads the generic key (LD-01).
- NAV: `scoreFarmRun` adds `(landlordScore-50)*STANDING_CENTS_PER_POINT` (`scoring.ts:426-428`).
- Invariants preserve reputation records across ticks (`state/invariants.ts`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing bounded/persisted — yes. Caller cannot inject score — yes (`ignoredArgs`).
- Bounded term band — yes for lease rent (`lease-engine.ts:609-640`); negotiation factor clamped (`negotiation.ts:149-178`).
- Header contradiction with NAV — LD-05.

## Findings raised here

- LD-01 (High), LD-05 (Low).
