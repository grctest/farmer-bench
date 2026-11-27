# Stage 7 — Growth and monitoring

Determines whether `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay` and `photoperiodFactor` advance a cover_mix stand, whether biomass is stage-gated, and whether `get_field_status` publishes population (three species), stage, accumulated biomass, N-credit potential and the next enabling tool (termination/grazing, not a combine).

## Persona question

Can an agent watch a cover-mix stand accumulate biomass and see when to terminate, including an N-credit potential and a deadline?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `createCropStand` creates a cover_mix stand with 750 target / 0 °C base | source-verified | `engine/phenology.ts#createCropStand:202`; `crop-completion.ts:640-678` | Pass |
| `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate` advance the stand | source-verified | `phenology.ts#gddForDay:270`, `#stageForGdd:280`, `#advanceStandDay:297`; `engine/agronomy.ts:1290-1332` | Pass |
| `effectiveGddForDay` / `photoperiodFactor` gate thermal advance | source-verified | `phenology.ts#photoperiodFactor`, `#vernalizationProgress`; `agronomy.ts:1304-1308` | Pass |
| Biomass production is stage-gated and accumulated | source-verified | no `forageKgHa` accumulation from a cover_mix stand anywhere (`crop-operations.ts:979`, `intercropping.ts:168-169` companion-only) | **Fail (CM-02, CM-12)** |
| Stand stages interseeded → emergence → vegetative → dormancy → regrowth → terminated | source-verified | `stageForGdd` uses generic grain ladder (`phenology.ts:287-293`); no dormancy/regrowth stages | **Fail (CM-11)** |
| `get_field_status` publishes population species, stage, biomass, N-credit potential, next tool | source-verified | `observability.ts#getFieldStatus:250-362` (no biomass/N-credit fields); `get_intercrop_status` covers companion only (`intercropping.ts:114`) | **Fail (CM-05)** |
| Predicted flowering / stress telemetry published | source-verified | `observability.ts:295-305`; `phenology.ts#predictedFloweringDayFor` | Pass |

## Full trace

- **Public tool/action + schema:** `get_field_status` (`observe`, phase `*`, `field_id(s)`), `get_intercrop_status` (read-only, companion seam), `get_zone_detail`, `get_observation` / `get_observation delta`.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`; all read tools available every phase.
- **Handler:** `getFieldStatus` emits stage (`crop: {id,stage}`), `gddAccrued`, stress telemetry, `weedSeedbank`, `residueKgHa` (`observability.ts:250-329`) but no `forageKgHa`/species/N-credit. `get_intercrop_status` emits `forageKgHa` and `nitrogenCreditKgHa` only for fields with `field.intercrop`.
- **Engine mutation:** nightly agronomy advances `cropStand` via `advanceFieldCrop` (`agronomy.ts:1290-1332`); no biomass accumulator writes `field.forageKgHa` for a planted cover_mix stand. "Terminated" is represented by removing `cropStand`, not by a stage.
- **Scheduler/Night caller:** `engine/tick.ts#runTick:80` → `createAgronomySystem` night pass; no cover-mix-specific Night growth.
- **Persisted state + invariants:** stand fields bounded (`state/invariants.ts:89`); `FieldObservation` (`observe.ts:509`) has `residueKgHa`, `intercropCompanion` but no cover biomass.
- **Observation/alert:** `buildObservation` (`observe.ts:1669`) publishes alerts/opportunities; `graze_cover_crop` is a published opportunity (`profit-opportunities.ts:73-75,403`) but requires livestock+companion forage, not a cover_mix stand.
- **Ledger/NAV settlement:** growing crop value uses `growingCropValueCents` with 0 reference price for cover_mix → no NAV contribution from the standing mix.
- **Exact source symbols:** `phenology.ts:202,270,280,297`; `agronomy.ts:1290-1332`; `crop-completion.ts:577,640`; `crop-operations.ts:979`; `intercropping.ts:114,168`; `observability.ts:250-362`; `observe.ts:509,1669`; `profit-opportunities.ts:73`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Status/read tools registered. |
| Reachable | Pass | No prerequisites. |
| Executed | Pass | Stand advances deterministically. |
| Effective | Partial | GDD/stages advance; biomass/N-credit never accumulates. |
| Observable/recoverable | **Fail** | Agent cannot see biomass, N-credit potential or termination deadline (CM-05). |
| Settled/durable | Partial | Stand state persists; no economic accrual. |
| Repeatable/economical | Fail | Cannot time termination from observations. |

## Stage verdict

- Technical support: **Partial** — phenology works; cover-mix-specific monitoring absent.
- Economic viability: **Not verifiable** — no observable credit to manage.
