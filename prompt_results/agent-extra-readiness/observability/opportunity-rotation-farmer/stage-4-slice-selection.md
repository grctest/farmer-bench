# Stage 4: Slice selection

Is the visible opportunity list a fixed leading slice that never rotates, or does it change with active domains?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| list is recomputed, not memoized across states | Pass | `selectObservedOpportunities(visibleOpportunities)` `observe.ts:3213` |
| bounded slice | Pass | `MAX_OBSERVED_OPPORTUNITIES = 8` `observe.ts:103` |
| critical lever reserved | Pass | `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` `observe.ts:122` |
| more than one critical lever can appear | **No** | `rest` excludes every critical id `observe.ts:651-653`, then `critical.slice(0, reserved)` `660-661` |
| returned list is descending relevance | **No** | critical item is prepended before higher-relevance `rest` items `660-663` |

## Stage trace

- Tool/schema: `Observation.opportunities` (`observe.ts:1934`).
- Handler: `selectObservedOpportunities` (`observe.ts:644-664`).
- Engine mutation: none.
- Observation/alert: rotation into the slice works for non-critical levers; critical levers are limited to one.
- Ledger/NAV: n/a.

**Stage verdict: partially functional.** The slice rotates, but selection and order diverge from the documented intent.
