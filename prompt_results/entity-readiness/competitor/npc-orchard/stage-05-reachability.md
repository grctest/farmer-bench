# Stage 5 - Reachability

Verdict: **Partially functional**: exposed and reachable, but no refusal path exists on the read-only tool.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `get_competitors` is registered once | source-verified | `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`, `:2902-2912` |
| Phase `'*'`, domain `competitors`, read-only | source-verified | `advanced-systems.ts:2757-2760` |
| No state prerequisite hides it | source-verified | `src/farmbench/tools/registry.ts:955-979`; the entry declares no `available`/`prerequisite` |
| It reports rows, summary, shared capacity, clearing and relative NAV | source-verified | `advanced-systems.ts:2848-2899` |
| It never refuses | source-verified | handler always returns `code: 'OK'` (`:2848`) |
| Real refusals live in booking tools | source-verified | `src/farmbench/tools/registry/logistics.ts:1355-1390` (`SLOT_FULL`, `nextAvailableDay`); `src/farmbench/tools/registry/machinery/hire-contractor.ts:380-410` (`CONTRACTOR_UNAVAILABLE`, `nextAvailableWeek`) |

## Complete trace

- **Public tool/action and schema**: `get_competitors` (`action: get_status`, `phase: '*'`, `readOnly: true`, no input schema) - `advanced-systems.ts:2756-2762`.
- **Registration/availability**: `advancedSystemsToolEntries`.
- **Handler**: `advanced-systems.ts:2763-2900`.
- **Engine mutation / scheduler / ledger**: none.
- **Persisted state and invariants**: reads `state.competitors`, `state.market`, `state.inventory`, `state.scheduled`.
- **Observation/alert**: the payload itself.

## Findings

- **NO-06 (Low)**: the contract asks for a specific refusal when the queue is full; the tool is read-only and always `OK`. Fix: add an occupancy status with an enabling tool, or document the read-only scope. Positive regression: a full queue returns `FULL` plus `schedule_delivery`/`nextAvailableDay`. Negative regression: a non-full day stays `OK`.
