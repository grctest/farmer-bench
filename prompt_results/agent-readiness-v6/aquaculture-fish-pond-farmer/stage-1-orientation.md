# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: pond tools and the aquaculture domain are discoverable before construction, without treating the generic enterprise status as a pond catalogue.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Pond tools | `cropAnimalExpansionToolEntries` (`src/farmbench/tools/registry/crop-animal-expansion.ts`) registers `build_fish_pond` (474), `create_fish_harvest_work_order` (515), `stock_fish_pond` (551), `harvest_fish_pond` (584), `sell_fish` (660), `get_fish_pond_status` (701), `manage_fish_pond` (740) | source-verified |
| Registration | spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), sorted by fractional order 149-152.7 | source-verified |
| Availability | `availableToolsForState` filters by phase; pond tools are ordinary entries (no livestock prerequisite for build/status) | source-verified |
| Domain activation | `activeDomains` activates `aquaculture` on pond count (`src/farmbench/engine/active-domains.ts`, per `lat.md/state-model.md#Active domains`) | source-verified (doc + symbol) |
| Status readout | `get_fish_pond_status` -> `fishPondStatus` (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| Enterprise status | `get_enterprise_status` is generic; the pond rows come from the pond status tool, not from it | source-verified |
| Observation | `buildObservation` includes pond notices (`POND_*` alerts) | source-verified |

## Gate results

- Exposed: pass - exactly one entry per pond tool, provider-visible.
- Reachable: pass - status/build are callable from the opening farm with an owned field.
- Executed: read-only.
- Observable: pass - pond status is its own readout.
- Settled/durable: n/a (reads).

No findings at this stage.
