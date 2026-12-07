# Stage 1: Orientation

Discover pond tools and aquaculture status before construction.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`. |
| Schema | `get_fish_pond_status` takes no args; output lists ponds and published economics. |
| Registration/availability | defined once in `cropAnimalExpansionToolEntries` (`src/farmbench/tools/registry/crop-animal-expansion.ts:703`), phase `*`, no prerequisite. |
| Handler | maps `fishPondStatus(pond, clock)` (`animal-enterprises.ts:395`). |
| Engine mutation | none (read-only). |
| Scheduler/Night caller | n/a. |
| Persisted state/invariants | reads `extendedSystems.aquaculture.ponds`. |
| Observation/alert | pond notices in `observe-alerts.ts:1780-1856`. |
| Ledger/NAV | none. |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` (395). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: status tool is argument-free.
2. Registration: exactly one entry.
3. Availability: phase `*`, no domain prerequisite, so it is discoverable before any pond exists.
4. Handler: pure read.
5. Engine mutation: none.
6. Night: n/a.
7. Invariants: n/a.
8. Observation: pond rows only when ponds exist; economics block always present.
9. Ledger: none.
10. Evidence: source-verified.

`get_profit_levers` lists `build_fish_pond` (`profit-opportunities.ts:318`), so the enterprise is discoverable.

## Verdict

Fully functional in source. Note that generic enterprise status may omit pond rows when no pond exists; `get_fish_pond_status` is the authoritative pond readout.
