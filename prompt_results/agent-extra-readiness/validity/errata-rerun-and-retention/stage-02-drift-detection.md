# Stage 2 — Drift detection

Changing `rulesHash`/`scoringHash` in provenance: does `detectAdapterDrift` flag
a new-entry requirement?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Compares six dimensions? | provider, model, settings, rules, catalog, scoring | `src/farmbench/validity/bundles.ts:86-116` |
| Sets `requiresNewEntry`? | Yes when any changed | `src/farmbench/validity/bundles.ts:108-115` |
| Validates provenance first? | Yes | `src/farmbench/validity/bundles.ts:90-91` |
| Caller | `assertSameAdapterEntry` (`bundles.ts:118-127`) |  |
| Caller of that | `evaluateDisclosureGate` only when `adapter` is passed (`disclosure.ts:190-193`) |  |
| Is `adapter` passed on release? | **No** — `gates.evaluateDisclosure` calls with 3 args (`gates.ts:622-626`) |  |
| Consumed by leaderboard? | No | `src/farmbench/season/reports.ts:126-147` |

## Trace

- Tool/schema: `ResultProvenance`.
- Registration/availability: exported; reachable from disclosure tests and the public barrel.
- Handler: `detectAdapterDrift` (`bundles.ts:86`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: returns a boolean `requiresNewEntry`.
- Observation/alert: `AdapterDrift` object.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/bundles.ts#detectAdapterDrift`.
- Evidence class: source-verified.

Verdict: **Partially functional**: the detection is correct but no report or
release path consults it. See F16-2.
