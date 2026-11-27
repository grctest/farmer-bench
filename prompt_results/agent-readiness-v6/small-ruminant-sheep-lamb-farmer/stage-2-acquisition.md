# Stage 2 — Acquisition

Stage verdict: Fully supported by source — canonical species/aliases, starter reserves, pasture/fence and housing gates, cash checks, and unique herd ids are wired.

## Scope

`buy_livestock` for `sheep` and aliases, separate `guardian_dog` herd where supported, `order_input` feed/`sheep-mineral`, `manage_pasture` assign/status/cut, `lease_pasture`, and housing capacity.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | source-verified |
| Provider schema / fallback / aliases | `species`/`head`/`unit` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; livestock prerequisite `buy_livestock` enabling in rejection data | source-verified |
| Handler | `buyLivestock` validates species, cash, head limits, and sets adult purchase birth date/feed defaults | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`; `src/farmbench/engine/species-husbandry.ts#detailKindFor` (guardian_dog -> working_dog) | source-verified |
| Scheduler / Night caller | arrival standstill via `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` in Night tick | source-verified |
| Persisted state / invariants | unique herd ids; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_herd_status`, `get_species_status` | source-verified |
| Ledger / NAV / scoring | purchase posts cash/feed; herd value bucket in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Buying sheep creates a herd with safe birth dates and short feed/water reserves; `order_input` schedules feed/mineral delivery; `manage_pasture assign` and `lease_pasture` supply grazing; guardian dogs form a compatible `working_dog` detail herd.

## Negative / guard path

Unknown species returns `UNKNOWN_SPECIES`; insufficient cash returns `INSUFFICIENT_FUNDS`; incompatible species detail returns `WRONG_SPECIES`; capacity/fence failures reject before mutation.

## Source citations

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
- `src/farmbench/engine/species-husbandry.ts#detailKindFor`
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`
- `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`

## Findings

No stage-specific finding.
