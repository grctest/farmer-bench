# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `UNKNOWN_NEIGHBOUR`/`INVALID_COUNTERPARTY` codes | `src/farmbench/tools/registry/community.ts:730-742,173-183` | source-verified |
| `clampStanding`/`clampScore` | `src/farmbench/engine/community.ts:635-642; src/farmbench/engine/reputation.ts:394-400` | source-verified |
| `buyerStandingBlock` | `src/farmbench/engine/buyer-standing.ts:112-117` | source-verified |

## Complete trace

- Missing key: `findNeighbour` returns undefined and tools return `UNKNOWN_NEIGHBOUR` before mutation.
- Out-of-range standing: both clamps bound to 0..100; a caller cannot forge a band.
- Blocked sale: quality/blacklist gates return specific codes with enabling tools.
- Guard paths were not runtime-probed.

## §3 specific checks

- Rejections are specific and non-destructive in source.
- Recovery is through public tools (`record_chain_audit`, `manage_storage`, `end_day`, domain reads).

## Findings raised here

- NB-01 (Medium)
