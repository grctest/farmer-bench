# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified).

## Claim under test

The greenhouse is a field seam on `field.greenhouseClimate`, not a structure asset; separate protected-cultivation structures live in their own asset model. `enableGreenhouseClimate` is the reachable way to instantiate the seam; `greenhouseToolEntries` exposes the manage actions exactly once in the correct domain with provider-visible schemas; no shadow registration presents the seam as a buyable machine; enabling writes persisted state; a second enable cannot duplicate the seam or reset a running crop; protected structures resolve to distinct ids.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Field seam | `src/farmbench/engine/greenhouse-climate.ts#greenhouseFor` 68-72 reads `field.greenhouseClimate` | source-verified |
| Enable | `#enableGreenhouseClimate` 108-140: requires `field.protectedStructure`, refuses `ALREADY_CONTAINED`, writes mode/setpoint/humidity/degree-hours/scout/beneficials with the clock stamp; no crop mutation | source-verified |
| Disable | `#disableGreenhouseClimate` 147-165 -> `clearProtectedStructureSeams` | source-verified |
| Tool surface | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` 34-285: one `manage_greenhouse` (order 110.1, domain `field_work`, phase M/A/E) with actions enable/disable/service/climate/scout/beneficials/status | source-verified |
| No shadow machine | The seam is not in `state.machinery.machines`; the protected structure is a separate `ProtectedStructureState` + `state.structures` entry | source-verified |
| Protected structures distinct | `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES` 16-56 (greenhouse, high_tunnel, nursery, cold_frame); ids allocated per field, `MAX_PROTECTED_STRUCTURES` 20 | source-verified |
| Build path | `build_protected_structure` (`src/farmbench/tools/registry/crop-animal-expansion.ts` 202-228) -> `#buildProtectedStructure` (posts capital, appends structure + protected record + field cover) | source-verified |
| Duplicate | `enable` refuses an existing seam; build refuses a second structure on the same field | source-verified |

## Notes

- Enabling does not disturb the crop stand; it only adds the climate record.
- The structure asset and the climate seam are separate representations, which the status tool reports distinctly (`coveredAcres` vs climate fields).
