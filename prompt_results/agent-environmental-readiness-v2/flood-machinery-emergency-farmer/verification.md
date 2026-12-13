# Verification ledger

Method: read the non-test `lat.md` documents (`weather`, `environmental-systems`,
`compliance-trade`, `tool-domains`, `tool-catalog` and the rest of the top-level set),
`README.md`, the prompt, and the cited source files/symbols. Every claim in this folder is
source-derived. No app, dispatcher probe, season, or model provider was run in this batch, so
runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Flood auto-opens an incident | `src/farmbench/engine/events.ts#createEventSystem` -> `openIncident` |
| Flood playbook has 3 priced actions, 22,000c/day | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` |
| Responses charge once-keyed cash and mutate assets | `#respondToIncident`, `#applyPlaybookAssetEffect` |
| Nightly losses are once per deadline key | `#advanceIncidentsNight` (`incidentLossOnceKey`) |
| Losses cap at four | `MAX_UNMITIGATED_LOSSES = 4` |
| Exposure requires an **open** flood incident | `events.ts` Night branch (`status === 'open'`) |
| Events system runs before labor | `src/farmbench/engine/systems.ts#createStandardSystems` |
| Protection stamps are never read | grep: only writes/clears of `floodProtectedThroughDay`/`YearIndex` |
| Cold store only set by `check_cold_chain` | grep `coldStore` across `src/` |
| `coldStoreDamagedIds` discarded | `events.ts` keeps `.state` only |
| Flood trigger is a seeded draw, no weather gate | `createEventSystem` (live gates: heat dome, derecho) |
| `major_flood` has no live trigger | `CALIBRATED_EXTREMES` entry, `extremeTriggerBasis` |
| Two flood durations | catalog `duration_ticks: 12` vs `armCatalogEvent`/`majorFloodDurationTicks` |
| Incident cap is swallowed | `openIncident` `RECORD_CAP_EXCEEDED`; `if (!opened.ok) continue;` |
| `payForSandbags` not in provider schema | `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`, not `V4_HANDLER_ARG_KEYS` |
| Cold-store factors 0.5 / 0.5 | `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR` |
| Condition loss reaches NAV | `src/farmbench/engine/scoring.ts` machinery/structures basis |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. With seed 1 and 365 days, does a flood occur, and on which day/phase?
2. Does the armed-flood path (`armCatalogEvent`) actually produce the 70-tick event and open the
   incident with the same descriptor?
3. Is the incident cap reached in a doubled-shock year before the flood draw?
4. Does a sandbagged cold store still lose condition on the second exposure night (expected yes
   from source)?
