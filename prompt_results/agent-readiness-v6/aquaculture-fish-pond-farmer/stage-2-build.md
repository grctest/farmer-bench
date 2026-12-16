# Stage 2 - Build

Verdict: **Fully functional**.

Goal: `build_fish_pond fieldId acres` requires an owned, unoccupied field, posts capital and a structure with unique ids, and reaches NAV.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `build_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:474`) |
| Engine | `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:1095+`) | source-verified |
| Owned-field gate | `parcel.tenure !== 'owned'` -> `FIELD_NOT_OWNED` (`:1114-1117`) - matches the advertised condition; a lease does not qualify | source-verified |
| Unoccupied gate | pending work / existing crop -> `FIELD_UNAVAILABLE` (`:1125`); already ponded -> `FIELD_ALREADY_PONDED` (`:1130`) | source-verified |
| Acreage | `acres > field.acres` -> `CAPACITY_EXCEEDED`; must match the field within 1e-6 (`:1132-1141`) | source-verified |
| Capital | `acres * POND_CAPITAL_CENTS_PER_ACRE` (`:1146`), `INSUFFICIENT_FUNDS` before posting (`:1150`) | source-verified |
| Structure/NAV | pond structure appended and priced by `pondStructureConditionCents` (`src/farmbench/engine/scoring.ts`) | source-verified |
| Ids | pond/structure ids from persisted allocation, unique by invariant | source-verified |
| Enabling response | refusal names the field/pond state and next tool | source-visible |

## Gate results

All applicable gates pass: capital posts once, the structure is NAV-bearing, and the owned-field condition is enforced in the handler.

No findings at this stage.
