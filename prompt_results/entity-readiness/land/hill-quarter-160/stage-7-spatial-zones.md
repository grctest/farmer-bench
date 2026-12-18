# Stage 7 — Spatial zones and per-zone truth (`hill_quarter_160`)

**Stage verdict: Fully functional.** Zone bounds, builders, yield factor, zone soil roll-up, per-zone history and zone NAV/observation are all live. A newly acquired hill quarter has no zones until the agent calls `define_zones`, which is a reachable, non-hidden path.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `FIELD_ZONES_MIN=1`, `MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`/`MAX=200`, `ZONE_ACRES_TOLERANCE=0.01` | source-verified | `engine/field-zones.ts:31-41` |
| `assertFieldZones` validates id uniqueness, acres, yield potential, drainage, progress | source-verified | `field-zones.ts#assertFieldZones:73-172` |
| `buildFieldZonesFromSamples`/`FromPlan`, `createFieldZones`, `rollupZoneScalars`, `fieldZonesYieldFactor` | source-verified | `field-zones.ts:315-528,175-190,254-298` |
| `zoneHistories` and `zonedRotationPenaltyFactor` read per-zone history | source-verified | `field-history.ts#zoneHistoryKey:255`, `#zonedRotationPenaltyFactor:538`; `state/field-state.ts:143-145` |
| `realism/zone-nav.ts#zoneCropValues` reaches NAV/quality | source-verified | `engine/realism/zone-nav.ts#zoneCropValues`; `engine/observe.ts` zone views; `scoring.ts#computeDetailedNav:1922` |
| `zoneBriefingAlerts` publishes zone alerts under `realism_v1` | source-verified | `engine/realism/zone-observation.ts#zoneBriefingAlerts:45-69`; `observe-views.ts:5034` |
| Absent zone keys stay bit-identical under `standard` | source-verified | `field-zones.ts#fieldZonesYieldFactor:180`; `zone-observation.ts` header:1-5; `scoring.ts#environmentalQualityBreakdown` field-neutral defaults |

## Complete trace

- **Public tool/action + exact schema.** `define_zones` (domain `management_zones`, action `define_zones`, order 115.5, phase `*`) has a declared closed schema: `fieldId`/`field_id` required, `plan` array with `minItems:1`/`maxItems:6` of `{id: ^Z-[0-9]{2}$, acres>0, soilClass?, slopePct 0..100, drainageClass?, yieldPotentialPct 0..200, cropId?}`, `samples` array of `{phosphorusKgHa, potassiumKgHa, ph, organicMatterPct?, id?, xM?, yM?, cropId?}`, `maxZones` (`tools/registry/advanced-systems.ts#defineManagementZonesTool:2657-2720`). `get_management_zones` (order 115) reads the committed layout.
- **Registration and availability predicate.** One registration each; no prerequisites. `define_zones` is a public state writer routed through `facade.commitZoneDefinitions`, which re-runs `assertStateInvariants`, `assertNoCatalogReferences` and `assertDomainCapabilities` (`engine/facade.ts:373-387`).
- **Handler.** `parseZoneDefinitions` validates catalog crop ids and zone geometry; `createFieldZones` calls `buildFieldZonesFromSamples` or `buildFieldZonesFromPlan`, seeds zone soils/histories and returns updated state (`advanced-systems.ts:2721-2765`; `field-zones.ts#createFieldZones:463-527`).
- **Engine mutation.** `FieldState.zones`, `zoneSoils`, `zoneHistories`, `managementZones`, `gridRef`. `assertFieldZones` is also called by `scenario.ts#buildOpeningStripZonesForField` for opening fields; newly acquired fields get zones only via `define_zones`.
- **Scheduler/Night caller.** Zoned crops are advanced by `createAgronomySystem` / `zone-fanout` plan and harvest fan-out; `scheduler/zone-commit.ts#applyZoneCompletion` commits completed zones. Zone NAV is read by `computeDetailedNav` and `zoneCropValues` (`engine-support.md#Zones and spatial readers:73-76`).
- **Persisted state and invariants.** `assertFieldZones` plus `assertRealismContracts`; zone acres may not exceed field acres by more than 0.01. `withFieldZoneHistories` seeds persisted zone history from existing rows. Absent zone keys are omitted from canonical JSON, keeping standard-mode hashes unchanged (`state-model.md:5`).
- **Observation/alert.** `get_field_status(include_zones)` returns per-zone rows `{zoneId, acres, cropId, yieldPotentialPct}` (`observability.ts:549-557`); `zoneBriefingAlerts` flattens `buildZoneAlerts` cause chains with `enablingTool` hints (`zone-observation.ts:45-69`), invoked in `buildObservationContext` (`observe-views.ts:5034`).
- **Ledger/NAV settlement.** `fieldZonesYieldFactor` multiplies acres-weighted `yieldPotentialPct` into zoned yield (`field-zones.ts:175-190`, ≤1-zone returns exactly 1). `zoneCropValues` returns null without live zone stands so standard NAV stays identical with or without realism code (`engine-support.md:75`).
- **Exact symbols.** `field-zones.ts#FIELD_ZONES_MIN`, `#FIELD_ZONES_MAX`, `#ZONE_YIELD_POTENTIAL_MIN`, `#ZONE_YIELD_POTENTIAL_MAX`, `#ZONE_ACRES_TOLERANCE`, `#assertFieldZones`, `#fieldZonesYieldFactor`, `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan`, `#rollupZoneScalars`, `#createFieldZones`; `realism/zone-nav.ts#zoneCropValues`; `realism/zone-observation.ts#zoneBriefingAlerts`.

## Note

The opening scenario attaches two strip zones to opening fields (`scenario.ts:731`), but a hill quarter acquired later is zone-less until `define_zones` is called. That path is exposed and reversible; it is not a hidden prerequisite. No finding is raised for this beyond documenting the reachability requirement.
