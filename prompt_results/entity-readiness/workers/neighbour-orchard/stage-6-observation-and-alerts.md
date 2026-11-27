# Stage 6 — Observation and alerts

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `communityReport` band/distance/bearing/flags | `src/farmbench/engine/community.ts:382-458` | source-verified |
| `buildObservation` notices/reputation | `src/farmbench/engine/observe.ts:1246-1257,1820-1824,2449-2451` | source-verified |

## Complete trace

- Neighbour band, distance/bearing where relevant, and notices with enabling tools are published.
- The dual-write seam avoids a hidden standing change; the priced-vs-donated split is not disclosed (NB-03).
- Neighbour interactions are synchronous, so tools publish post-trade state.

## §3 specific checks

- Standing band and spatial attributes are observable.
- Next enabling action is published for donation/landscape tools, less so for generic trade.

## Findings raised here

- NB-03 (Low)
