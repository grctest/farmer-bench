# Stage 5 - Reachability

Verdict: **Partially functional**: exposed and reachable, no refusal path on a read-only tool.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `get_competitors` is registered once | source-verified | `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`, `:2902-2912` |
| Phase `'*'`, domain `competitors`, read-only | source-verified | `advanced-systems.ts:2757-2760` |
| No state prerequisite | source-verified | `src/farmbench/tools/registry.ts:955-979`; no `available`/`prerequisite` on the entry |
| Reports rows, summary, shared capacity, clearing, relative NAV | source-verified | `advanced-systems.ts:2848-2899` |
| Never refuses | source-verified | always `code: 'OK'` (`:2848`) |
| Refusals live in booking tools | source-verified | `src/farmbench/tools/registry/logistics.ts:1355-1390`; `src/farmbench/tools/registry/machinery/hire-contractor.ts:380-410` |

## Complete trace

- **Public tool/action and schema**: `get_competitors` (`get_status`, `'*'`, read-only, no input schema).
- **Registration/availability**: `advancedSystemsToolEntries`.
- **Handler**: `advanced-systems.ts:2763-2900`.
- **Engine mutation / scheduler / ledger**: none.
- **Persisted state and invariants**: reads arena, market, inventory, scheduled.
- **Observation/alert**: the payload.

## Findings

- **NW-06 (Low)**: no full-queue refusal exists. Fix: add occupancy status with an enabling tool, or document read-only scope. Positive regression: full queue returns `FULL` plus `schedule_delivery`/`nextAvailableDay`. Negative regression: non-full day stays `OK`.
