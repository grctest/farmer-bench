# Stage 1 — Identity, catalog and zone creation

Verdict: **Not functional** for flower zones. Zone creation is bounded and live, but `CROP_IDS` has no flower crops and `ZoneState`/`ZoneWithCrop` have no cut counter.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower crop id or flower zone tool argument |
| Reachable | Fail | No flower crop row for a zone stand |
| Executed | Fail | `createFieldZones:461` builds zones but no flower identity |
| Effective | Fail | No cut counter in zone state |
| Observable and recoverable | Fail | No flower zone view |
| Settled and durable | Fail | No flower zone state to persist |
| Repeatable and economical | Fail | No flower zone season |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Crop ids are closed | `src/farmbench/catalog/schemas.ts#CROP_IDS:43` | 15 grain/forage ids; no `cut_flowers`/`sunflower_flowers` | source-verified |
| Crop loader is live | `src/farmbench/catalog/crops.ts#loadCropCatalog:11` | Loads catalog rows for `CROP_IDS` only | source-verified |
| Zone bounds are published | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN:27`, `#FIELD_ZONES_MAX:30` | 1–6 zones | source-verified |
| Zone validation is live | `src/farmbench/engine/field-zones.ts#assertFieldZones:68` | Acreage/shape bounds for known crops | source-verified |
| Zone builders are live | `src/farmbench/engine/field-zones.ts#buildFieldZonesFromSamples:310`, `#buildFieldZonesFromPlan:377`, `#createFieldZones:461` | Real zone state for field parcels | source-verified |
| Zone state has no cut counter | `src/farmbench/engine/state/realism-contracts.ts#ZoneState:12` | Soil/crop/stand fields; no `cutCount` | source-verified |
| Field/parcel state is live | `src/farmbench/engine/state/land-state.ts#LandParcelState:17`, `src/farmbench/engine/state/field-state.ts#FieldState:31` | Parcel/field records; no flower-specific fields | source-verified |
| Design intent describes zones | `lat.md/spatial-realism.md:9-11`, `lat.md/land-water.md:7` | Zones documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Zone tools are generic; no flower crop id is admitted.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** `createFieldZones:461` builds zones for a field, independent of flower crops.
4. **Engine mutation.** No flower zone identity or cut counter is written.
5. **Scheduler / Night caller.** `advanceAllZones:604` runs for zone stands of known crops.
6. **Persisted state + invariants.** `assertFieldZones:68` validates zone shape; no flower cut field exists.
7. **Observation / alert.** `describeFieldZones:517` has no flower view.
8. **Ledger / NAV settlement.** No flower zone cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-01 and FZONE-02 (Critical). See `findings-and-fixes.md`.
