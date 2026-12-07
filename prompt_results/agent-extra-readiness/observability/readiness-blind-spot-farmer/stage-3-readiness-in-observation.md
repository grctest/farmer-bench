# Stage 3: Readiness in observation

Does the `Observation` carry the due chore, the due day and any blocked capability?

## Evidence matrix

| Field | Present | Evidence | Class |
| --- | --- | --- | --- |
| due chore labels | yes, as reason strings | `HerdCareObservation.due` `observe.ts:1351`; `observe-views.ts:3163` | source-verified |
| due day | one aggregate | `observe.ts:1362-1363`; `herdCareWithDueDay` `2770-2819` | source-verified |
| enabling tool | one generic value | `observe-views.ts:3184` (`husbandry_task`) | source-verified |
| blocked capability | field only | `observe.ts:1366`; never assigned | source-verified |
| alternatives | field only | `observe.ts:1367`; never assigned | source-verified |

## Stage trace

- Tool/schema: `HerdCareObservation` (`observe.ts:1349-1368`).
- Handler: `herdCare` built at `observe-views.ts:3131`; due day added at `observe.ts:3476`.
- Engine mutation: none.
- Observation/alert: each reason maps to an interval in `CARE_DUE_INTERVAL_DAYS` (`observe.ts:2762-2768`); unknown reasons get `due = now` (`2789-2791`).
- Ledger/NAV: n/a.

The due day is the minimum across all reasons, so the agent cannot see that, for example, water is due today but bedding is due in five days. See RD-01 and RD-02.

**Stage verdict: partially functional.**
