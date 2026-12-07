# Stage 1 - Identity, catalog and acquisition

## Stage question

Is the greenhouse a **field seam** (`field.greenhouseClimate`) rather than a structure asset, is `enableGreenhouseClimate` the reachable way to instantiate it, does `greenhouseToolEntries` expose the manage actions exactly once with provider-visible schemas, and can enabling mint a duplicate seam or reset a running crop?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Climate is a field-local seam, not a machine | `src/farmbench/engine/state/field-state.ts:57` (`greenhouseClimate?`) | source-verified | Confirmed |
| Separate protected structures are their own asset record | `src/farmbench/engine/protected-cultivation.ts#ProtectedStructureState`; mirrored into `state.structures` by `buildProtectedStructure` | source-verified | Confirmed |
| Enable requires an existing protected structure | `src/farmbench/engine/greenhouse-climate.ts:115-117` returns `PREREQUISITE` when `field.protectedStructure === undefined` | source-verified | Confirmed |
| A second enable cannot duplicate the seam | `src/farmbench/engine/greenhouse-climate.ts:118-120` returns `ALREADY_CONTAINED` | source-verified | Confirmed |
| Enable writes persisted state | `src/farmbench/engine/greenhouse-climate.ts:121-136` writes mode/setpoint/humidity/degreeHours/sticky/release records | source-verified | Confirmed |
| One registry entry, no shadow machine registration | `src/farmbench/tools/registry/greenhouse.ts:40-44` (`manage_greenhouse`, domain `field_work`) | source-verified | Confirmed |
| Build tool for the structure itself | `src/farmbench/tools/registry/crop-animal-expansion.ts:202` (`build_protected_structure`) | source-verified | Confirmed |
| Invariant: climate without owning structure is rejected | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` (line ~1006) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_greenhouse` (`src/farmbench/tools/registry/greenhouse.ts:44`), action `enable` at `:60-66`; also `build_protected_structure` (`crop-animal-expansion.ts:202`).
2. **Schema/registration/availability** - registered once in `greenhouseToolEntries`; argument keys admitted through `src/farmbench/tools/input-schema-fallbacks.json` (`manage_greenhouse` keys: `action`, `fieldId`, `field_id`, `mode`, `setpointC`, `targetHumidityPct`, `beneficialId`, `beneficial_id`, `beneficial`, `verb`). Domain `field_work`, phase `M/A/E`.
3. **Handler** - `enableGreenhouseClimate(state, fieldId, state.clock)` at `greenhouse.ts:62`.
4. **Engine mutation** - `withClimate` writes `field.greenhouseClimate` (`greenhouse-climate.ts:94-105`, `:121-136`).
5. **Scheduler/Night** - no scheduler order is created; `advanceGreenhouseNight` is called from `src/farmbench/engine/labor-system.ts:510`.
6. **Observation** - `manage_greenhouse action=status` (`greenhouse.ts:214-277`) publishes mode, setpoint, humidity, degree-hours, sticky count, releases, fault, disease factor and `nextTool`.
7. **Ledger/NAV** - enable costs 0 (`costCents: 0`); the structure build posts capital to `equipment`/`cash` (`protected-cultivation.ts:241-249`).
8. **Invariants** - `assertGreenhouseState` validates the seam and requires the owning structure.

## Source-verified specifics and gaps

- The seam is genuinely field-local; protected structures are additionally recorded in `state.structures` so storm/flood/repair/resale apply (see stage 8/10).
- Enabling does not reset a running crop because it only writes the climate sub-object; `field.cropStand` is untouched.
- No shadow registration presents the greenhouse as a buyable machine.
- **Gap**: there is no direct `enableGreenhouseClimate` tool alias; the agent must use `manage_greenhouse action=enable`. This is a documented action surface, not a missing capability.
