# Stage 1 — Identity, catalog and discovery (field zones)

**Verdict: Fully functional** [source-verified].

The entity is per-field state `field.zones`, not a catalog parcel. `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`, `ZONE_YIELD_POTENTIAL_MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01` are all exported from `src/farmbench/engine/field-zones.ts:31-41` and enforced by `assertFieldZones` (`:73-172`: count, unique non-empty ids, positive acres, slope 0–100, drainage class, yield 0–200, unit-interval scalars, progress 0–100, acres ≤ field + tolerance). `assertRealismContracts` mirrors the checks at the per-tick invariant layer (`state/invariants-advanced-systems.ts:332-413`).

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Bounded zone identity | `field-zones.ts#FIELD_ZONES_MIN/MAX`, `#ZONE_YIELD_POTENTIAL_MIN/MAX`, `#ZONE_ACRES_TOLERANCE`, `#assertFieldZones` | `createFieldZones` (`:492`), `buildFieldZonesFromPlan` (`:398`), `scenario.ts#attachRealismZonesToField` (`:420`), `assertRealismContracts` (`:336`) | source-verified |
| Field carries zones once, with acres/soil/tenure/rent from land state | `state/field-state.ts#FieldState` (`zones`, `zoneSoils`, `zoneHistories` at `:160-169`), `state/land-state.ts#LandParcelState`, `catalog/data/parcels.json` (acres/soil_class/annual_rent per parcel) | `scenario.ts#buildOpeningStripZonesForField` / `#attachRealismZonesToField` materialize zones; parcels.json carries acres/soil class/rent, not zones (by design) | source-verified |
| Discovery: `get_field_status` | `tools/registry/observability.ts#getFieldStatus` (order 495, domain `observability`, phase `*`, `include_zones` default true) | projects zone rows `{zoneId, acres, cropId, yieldPotentialPct}` at `:549-557`, `zoneCount` at `:1165` | source-verified |
| Discovery: `get_management_zones` | `tools/registry/advanced-systems.ts#managementZonesTool` (order 115, name `get_management_zones`, domain `management_zones`, action `get_zones`, phase `*`, readOnly) | calls `describeFieldZones`; in `advancedSystemsToolEntries` (`:3091`) → `TOOL_REGISTRY` (`registry.ts:207`) | source-verified |
| Provider visibility / uniqueness | `tools/registry.ts#TOOL_REGISTRY` (`:844`), `#TOOL_BY_NAME` duplicate throw (`:908-917`), `#providerVisibleTools` (`:968`), `#exportToolSchemas` (`:1157`) | no `placeholder`/`agentSafe:false` on either zone read; schema canonicalized and exported | source-verified |
| Availability predicate | `tools/registry.ts#availableToolsForState` (`:1054`), `#isAgentAdmitted` (`:962`), `#toolsForPhase` | both reads declare phase `*` and no `prerequisite`/`available` predicate, so any correct agent in any interactive phase can call them; dispatcher enforces `availableToolsForSession` (`dispatcher.ts:1297`) | source-verified |
| `standard` bit-identical when keys absent | `field-zones.ts#zoneAcresTotal` (`:49`), `describeFieldZones` (`:547` `field.zones ?? []`), `realism/zone-nav.ts#zoneCropValues` (`:31` null), `grid-tick.ts#gridTickEnabled` (`:606` requires gridRef **and** zones), `assertRealismContracts` (`:335` skip) | absent keys yield empty/absent additive slices; no code writes zone fields on the zone-less path | source-verified |

## Complete trace

- **Public tool + schema.** `get_field_status` declares `fieldId`/`field_ids`, `include_zones`, cursor/limit; `get_management_zones` declares `fieldId`/`field_id`, `cursor`/`offset`, `limit` (paged at 25). Both have closed provider schemas via `TOOL_REGISTRY` canonicalization (`registry.ts:863-867`).
- **Registration + availability.** Both are in `TOOL_REGISTRY` through `observabilityToolEntries` (`registry.ts:136`) and `advancedSystemsToolEntries` (`registry.ts:207`), phase `*`, no prerequisite; admitted by `isAgentAdmitted` and visible in `providerVisibleTools()` / `exportToolSchemas()`.
- **Handler.** `getFieldStatus.invoke` builds `detail` from `describeFieldZones(state).fields` (`:541`) and emits zone rows; `managementZonesTool.invoke` calls `describeFieldZones(committed/state, fieldId)` (`:2751` region) and pages with `zone-observability.ts#paginate` (`tool-plumbing.md` map).
- **Engine mutation.** None — read-only tools; `describeFieldZones` derives `sharePct`, `yieldFactor` (`fieldZonesYieldFactor`) and `scalars` (`rollupZoneScalars`) without writing state.
- **Scheduler/Night caller.** None for identity; zone truth is consumed by the agronomy tick only when `field.zones` is present (`crops.md`/`spatial-realism.md`; `gridTickEnabled` above).
- **Persisted state + invariants.** `FieldState.zones/zoneSoils/zoneHistories`; `assertStateInvariants` (`state/invariants.ts:127`) → `assertAdvancedSystemsState` (`:212`) → `assertRealismContracts` validates 1–6, bounds, unique ids and acres; duplicate tool names rejected at registry construction.
- **Observation/alert.** `get_field_status` and `get_management_zones` are the discovery surface; `zoneBriefingAlerts` adds alert rows (stage 10).
- **Ledger/NAV.** No direct posting; zone identity feeds valuation only when stands exist (stage 11).
- **Exact source symbol set.** `field-zones.ts:31-41,73-172,528-566`; `advanced-systems.ts:2658-2763,2766-2820,3077-3101`; `observability.ts:495-557,1165`; `registry.ts:844-917,962-970,1054-1088,1157-1171`; `invariants-advanced-systems.ts:332-413`.

No finding at this stage. `standard` neutrality and discovery are source-verified; runtime was not probed.
