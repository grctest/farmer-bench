# Gate 6 — Observable and actionable

Fish status and notices disclose cause, affected ids, deadlines, and enabling recovery before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_fish_pond_status` plus the aquaculture readout on field rows | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Read-only status available regardless of pond state | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `fishPondStatus` derives health, survival, growth, water, oxygen, disease, and readiness | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Engine mutation | Notices emitted for shortage, oxygen, disease, mortality, health, care-due, and harvest-ready | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Scheduler/Night caller | Same-day aeration and treatment stamps suppress recomputation so the readout matches the fix | `src/farmbench/engine/animal-enterprises.ts#pondOxygenPct` |
| Persisted state | Pond ids, litres, percentages, and stamps published on every notice | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Notice-to-tool map covers all actionable `POND_*` codes with enabling tools | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Every material notice names `manage_fish_pond`, `aerate_fish_pond`, `treat_fish_pond`, or `harvest_fish_pond` | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Buyer/disposal gate | Mass-mortality and harvest-readiness notices disclose the sale consequence | `src/farmbench/engine/observe-alerts.ts#salesAlertEnablingTool` |
| Ledger/NAV settlement | `get_nav_breakdown` grounds disposal and sale consequences before settlement | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Verdict: Pass
Evidence class: source-verified
