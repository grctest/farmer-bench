# Stage 10 - NAV and resale

The grading bench and bouquet line are NAV-bearing structures counted once; inventory lots carry their booked value; invariants cover the collections.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| NAV structures | `computeNav` structures bucket | `src/farmbench/engine/scoring.ts:565-590` | Pass |
| NAV inventories | lot `valueCents` | `scoring.ts:565-575` | Pass |
| Detailed NAV | `computeDetailedNav` | `scoring.ts:1647` | Pass |
| Invariants | postharvest/value-added | `src/farmbench/engine/state/invariants-extra.ts:133-156,847-875` | Pass |

## Trace

- `buildPostharvestLine` appends a structure with `resaleValueCents = capitalCents`, counted once in the `structures` bucket (`postharvest.ts:408-418`; `scoring.ts:565-590`).
- Graded and processed lots are counted through `state.inventory` `valueCents` (`scoring.ts:565-575`).
- Invariants bound lines/day keys/batches and ids (`invariants-extra.ts:133-156,847-875`).

## Verdict

Fully functional: no double count observed.
