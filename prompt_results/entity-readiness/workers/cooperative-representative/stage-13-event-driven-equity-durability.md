# Stage 13 — Event-driven equity and patronage durability

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Night capital-call/patronage settlement | `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls#writeDownCoopFailure` | source-verified |
| `get_community` reflects co-op standing | `src/farmbench/engine/community.ts:382-458`; `community.ts:357-368` | source-verified |
| 4.2 km placement persists | `src/farmbench/catalog/data/community/neighbours.json:73-82` | source-verified |
| Equity/call history across year boundary | `src/farmbench/engine/coop.ts#coopEquityFromState`; `engine/finance/*-night.ts` | source-verified |

## Complete trace

- Capital-call events write equity/cash on the Night lending pass; `get_community` reads persisted neighbour standing; distance is a persisted neighbour field.
- Equity and call history persist in `state.extendedSystems.coop`; `patronage` capped once per year (`lat.md/community-welfare.md:31`).
- Standing priced-vs-donated split is not disclosed (NB-03); generic trade can bypass the channel (NB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Events mutate persisted state — yes. Distance real and nearby — yes. Carry across boundary — source supports.

## Findings raised here

- NB-01 (Medium), NB-03 (Low).
