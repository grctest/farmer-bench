# Stage 2 — Seeded generation

Does `seededBriefingRumours` produce deterministic, non-empty rumours under a fixed seed?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| One item per briefing tag | Yes | `BRIEFING_RUMOUR_TAGS.map(...)` `info-network.ts:342` |
| Deterministic | Yes | draws ride `uniform(seed, 'advice', ...)` keyed by year/day/tag `info-network.ts:354-362` |
| Non-empty | Yes | seven tags (`info-network.ts:320-328`) |
| Price claim when closes exist | Conditional | `seededPriceRumourClaim` `info-network.ts:250-313`, attached at `:365-380` |
| Never mutates farm | Yes | returns plain items; `stateChange: false` `info-network.ts:202,246` |

## Trace

- Tool/schema: `seededBriefingRumours(seed, yearIndex, observedDay, claimDay?, market?)` `info-network.ts:335-382`.
- Registration/availability: called by `get_observation` (`observe.ts:347`).
- Handler: pure function.
- Engine mutation: none.
- Persisted state: nothing persisted; regenerated each observation.
- Evidence class: source-verified.

Verdict: Stage functional. Output is deterministic and non-empty; a price claim appears only once two closes exist.
