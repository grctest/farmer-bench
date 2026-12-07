# Stage 1 - Orientation

Does the agent see which constants require a source or provisional tag?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `get_observation` returns `evidenceStatusSummary` on every call and `provenanceGapReport` only when `includeProvenanceGapReport === true` (`tools/registry/observe.ts:322-346`). |
| Registration/availability | Both fields are produced by live exported functions (`evidence-status.ts:63`, `evidence-status.ts:96`). |
| Handler | `observeToolEntries[0].tool.invoke` (`tools/registry/observe.ts:320`). |
| Engine mutation | None - read-only observation. |
| Scheduler/Night caller | Not applicable. |
| Persisted state/invariants | None. |
| Observation/alert | Status summary is always visible; the detailed gap report is opt-in. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/catalog/evidence-status.ts#evidenceStatusReport`, `#provenanceGapReport` |
| Evidence class | source-verified |

## Trace

The agent can discover the *aggregate* provenance status (`provisional`, `sourced`,
`verified`, `operator-supplied` counts) without special arguments, and can request the list
of provisional gaps. It cannot see, per catalog value it is about to trade on, which register
row (if any) backs that value. Neither field enumerates untagged catalog constants; both are
derived from `SOURCE_REGISTER` (`evidence-status.ts:74-107`).

## Result

Partially functional: aggregate orientation exists; per-constant tagging orientation does
not. Finding CPR-05 (Low).
