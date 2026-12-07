# Stage 1 — Registry declaration

Does `TOOL_REGISTRY` declare the information tools for all phases?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `get_info_network` entry | `src/farmbench/tools/registry/observe.ts:1521-1536`, `phase: '*'` at `:1527` | source-verified |
| `scout_field_visit` entry | `src/farmbench/tools/registry/info-economy.ts:589-752`, `phase: '*'` at `:595` | source-verified |
| Registry assembled from domain entries | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `observeToolEntries` spread into it | source-verified |
| Phase index includes `'*'` tools in all five phases | `TOOLS_BY_PHASE` documented in `lat.md/tools.md:15` | committed-artifact |
| Placeholder status | neither entry sets `placeholder`; grep `placeholder: true` finds none | source-verified |

## Trace

- Tool/schema: `get_info_network` (read-only) and `scout_field_visit` (paid mutation).
- Registration/availability: `observeToolEntries` and the info-economy entries; order 60 and 81.
- Handler: `informationNetworkSnapshot` (`info-economy.ts:144`) and the scouting handler (`info-economy.ts:598-750`).
- Engine mutation: `get_info_network` none; `scout_field_visit` pays cash/hours and appends history.
- Scheduler/Night caller: none.
- Persisted state/invariants: scouting history and field observation state.
- Observation/alert: `get_info_network` returns network status; scouting returns a record plus treatment.
- Ledger/NAV: scouting debits cash.
- Source symbol: `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/info-economy.ts`.
- Evidence class: source-verified.

## Result

Pass. Both information tools are declared for every phase.
