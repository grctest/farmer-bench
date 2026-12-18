# Stage 1: Identity, catalog and acquisition

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `greenhouseToolEntries` registers `manage_greenhouse` exactly once, domain `field_work`, phase `M/A/E`, generated provider-visible closed schema |
| Reachable | PASS | no `available`/`prerequisite` gate; phase filter admits M/A/E; enable requires only an installed protected structure |
| Executed | PASS | handler `enable`/`disable` route to live engine writers |
| Effective | PASS | `enableGreenhouseClimate` persists a real seam; `disableGreenhouseClimate` clears it |
| Observable and recoverable | PASS | `status`, `ALREADY_CONTAINED`, `NOT_FOUND`, `PREREQUISITE`; distinct structure ids |
| Settled and durable | PASS | build posts equipment/cash once; sale clears seams; seam carries no NAV bucket (correct) |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Public tool/action & schema.** `manage_greenhouse` (`src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, order 110.1). Handler reads `action`/`verb`, `fieldId`/`field_id`, `mode`, `setpointC`, `targetHumidityPct`, `beneficialId` aliases, `lotId`/`lot_id`. Provider schema is generated in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` via `fallbackInputSchema` → `fallbackArgKeysFor('manage_greenhouse')`; keys come from `input-schema-fallbacks.json` plus `COMMON_TOOL_ARG_KEYS` (which supplies `lotId`, `lot_id`, `inventoryLotId`), so every handler read is expressible. Closed `additionalProperties:false`.
- **Registration & availability.** One entry; `registry.ts#TOOL_BY_NAME` throws on duplicate names; `isAgentAdmitted` (placeholder !== true, agentSafe !== false) admits it; `providerVisibleTools`/`exportToolSchemas` include it; `availableToolsForState` applies only the phase filter. No shadow registration: `src/farmbench/catalog/**` contains no greenhouse equipment/machine row — the greenhouse is a protected structure, not a buyable machine.
- **Handler → engine mutation.** `enable` → `enableGreenhouseClimate(state, fieldId, clock)` writes `{mode:'closed', setpointC:18, humidityPct:70, targetHumidityPct:70, degreeHours:0, stickyCount:0, ...}` onto `field.greenhouseClimate`; refuses `UNKNOWN_FIELD`, `PREREQUISITE` (no `field.protectedStructure`), `ALREADY_CONTAINED`. `disable` → `disableGreenhouseClimate` → `clearProtectedStructureSeams`.
- **Structures are distinct assets.** `buildProtectedStructure` (`src/farmbench/engine/protected-cultivation.ts`) appends one `ProtectedStructureState` with id from `nextProtectedStructureId` (scans live structures, installed seams and every `PROTECTED-<year>-<seq>` ledger token) and a separate `state.structures` row at condition 100; `isProtectedStructure` validates kind; `MAX_PROTECTED_STRUCTURES = 20`.
- **Persistence, invariants, settlement.** The seam lives on `FieldState.greenhouseClimate`; `assertGreenhouseState` (`invariants-extra.ts`) requires an owning `protectedStructure`; `assertStateInvariants` (hub) runs from `dispatcher.ts` post-invoke, `tick.ts`, effects and scheduler. `scoring.ts` values `state.structures` only — the climate seam is deliberately not an asset. Build posts one balanced `equipment`/`cash` entry.
- **Observation.** `manage_greenhouse action=status` lists seam fields; `buildObservation` emits a `greenhouse` block only when `greenhouseClimate !== undefined` (`observe-views.ts`), so a climate-less field is never labelled as a managed greenhouse.

## Entity-specific checks

- A second `enable` returns `ALREADY_CONTAINED` and does not reset a running crop; `enableGreenhouseClimate` never touches `cropStand`. **PASS (source).**
- Protected structures resolve to distinct ids and can be sold/removed independently of the seam. **PASS (source).**
- No duplicate seam from a second build: `buildProtectedStructure` refuses `ALREADY_PROTECTED`. **PASS (source).**

## Findings

No stage-specific finding. Historical lead GH-01 (disposal clears every protected-structure seam) is source-verified resolved: `clearProtectedStructureSeams` removes cover, climate, `extendedSystems.protectedStructures` and the NAV structure row together.

Back to the [pack index](README.md).
