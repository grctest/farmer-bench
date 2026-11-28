# Stage 6 — Observation and alerts

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_reputation` reports named key | `src/farmbench/tools/registry/community.ts:289-353` | source-verified |
| Lease status/notice tools | `src/farmbench/tools/registry/leases.ts:1413,1463` | source-verified |
| Negotiation status publishes score | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-43` | source-verified |
| NAV standing split undisclosed | `community.ts:357-368`; `scoring.ts:400-428` | source-verified |

## Complete trace

- Agent can see named-lessor reputation, lease status/notices and negotiation status.
- Negotiation's published `relationshipScore` reflects the generic key, not the named lessor (LH-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing/lease/next action visible — yes. Correct standing in negotiation — LH-01.

## Findings raised here

- LH-01 (High), NB-03 (Low).
