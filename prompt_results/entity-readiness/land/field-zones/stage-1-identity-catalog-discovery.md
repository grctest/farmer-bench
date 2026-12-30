# Stage 1 — Identity, catalog and discovery

## Verdict

**Partially functional.** The zone model is fully identified, bounded and discoverable. The
"absent zone keys stay bit-identical under `standard`" comparator can no longer be executed as a
ruleset comparison: current source has a single `realism_v1` ruleset with zones and grid always on
(Low finding L-01).

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Zone count bounds 1..6 | `field-zones.ts#FIELD_ZONES_MIN` / `#FIELD_ZONES_MAX` | source-verified | `1` / `6`; enforced in `assertFieldZones` and `parseZoneDefinitions` |
| Yield-potential bounds 0..200 | `field-zones.ts#ZONE_YIELD_POTENTIAL_MIN` / `#ZONE_YIELD_POTENTIAL_MAX` | source-verified | `0` / `200`; enforced in `assertFieldZones`, `buildFieldZonesFromSamples` clamps, `parseZoneDefinitions` rejects |
| Acre tolerance | `field-zones.ts#ZONE_ACRES_TOLERANCE` | source-verified | `0.01`; `parseZoneDefinitions` sums integer thousandths, `assertFieldZones` sums floats |
| Zones built on an existing `FieldState` | `field-zones.ts#createFieldZones` | source-verified | finds `fieldId` in `state.fields`, throws `TypeError` when unknown |
| Samples or plan builder | `field-zones.ts#buildFieldZonesFromSamples` / `#buildFieldZonesFromPlan` | source-verified | samples → `buildManagementZones` quantile split; plan → `assertFieldZones` |
| Public commit tool | `advanced-systems.ts#defineManagementZonesTool` (`define_management_zones`, action `define_zones`) | source-verified | order 115.5, `phase: '*'`, `domain: 'management_zones'` |
| Public zone reader | `advanced-systems.ts#managementZonesTool` (`get_management_zones`, action `get_zones`) | source-verified | order 115, `readOnly: true`, pages at 25 |
| Per-zone detail reader | `observability.ts#getZoneDetail` (`get_zone_detail`) | source-verified | `zoneId` required, field-scoped |
| Field status zone rows | `observability.ts#getFieldStatus` | source-verified | `zoneCount`, `zones[]`, `include_zones` default true |
| Observation zone slice | `observe.ts#buildObservation` | source-verified | per-field `zones` with weight share, stand stage, history |
| Absent zone keys safe | `assertFieldZones`, `assertRealismContracts`, `zoneCropValues`, `fieldZonesYieldFactor` | source-verified | all return early / fall back when `zones` is `undefined` |
| Standard ruleset selectable | `run-config.ts#SPATIAL_DEFAULTS`, `invariants-advanced-systems.ts` | source-verified | no standard ruleset: `rulesetId` must be `realism_v1`; zones/grid default on |

## End-to-end trace

- **Public tool / action / schema**
  - `define_management_zones` (action `define_zones`, phase `*`, domain `management_zones`).
    Schema: `fieldId`/`field_id` (required), `plan[]` (1..6 items; `id` matches `^Z-[0-9]{2}$`,
    `acres` > 0, optional `soilClass`, `slopePct` 0..100, `drainageClass` enum, `yieldPotentialPct`
    0..200, `cropId`), `samples[]` (≥1; `phosphorusKgHa`, `potassiumKgHa`, `ph` required),
    `maxZones`. `additionalProperties: false`.
  - `get_management_zones` (action `get_zones`, read-only) → `describeFieldZones`.
- **Registration and availability predicate** — `advancedSystemsToolEntries` spreads
  `defineManagementZonesTool` (order 115.5) and `managementZonesTool` (order 115).
  `availableToolsForState` admits them for any state because neither declares `prerequisite` and
  `phase` is `'*'`; they are not in `PLACEHOLDER_TOOL_NAMES` and are admitted by
  `isAgentAdmitted`.
- **Handler** — `defineManagementZonesTool.invoke` → `parseZoneDefinitions` → `createFieldZones`
  → `describeFieldZones` for confirmation. Refusals use `zoneDefinitionRefusal` with codes
  `FIELD_REQUIRED`, `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `INVALID_ACRES`, `UNKNOWN_CROP` and
  `enablingTool: define_management_zones`.
- **Engine mutation** — `createFieldZones` replaces `field.zones`, and writes `zoneSoils` and
  `zoneHistories` for the same field in one return.
- **Scheduler / Night caller** — none: the commit is synchronous in the tool call; no Night pass
  re-derives zone identity.
- **Persisted state and invariants** — `FieldState.zones` (`ZoneState[]`), `zoneSoils`
  (`Record<string, SoilState>`), `zoneHistories` (`Record<string, FieldHistoryEntry[]>`).
  `assertStateInvariants` → `assertRealismContracts` re-checks 1..6 zones, unique non-empty ids,
  positive finite acres, slope 0..100, drainage class enum, yield potential 0..200, and the
  `ZONE_ACRES_TOLERANCE` sum; `assertHistoryAndGradedLots` re-checks the 4-season zone history cap
  and ordering.
- **Observation / alert** — `describeFieldZones` returns per field `zoneCount`, `headlandAcres`,
  `yieldFactor` (`fieldZonesYieldFactor`), `scalars` (`rollupZoneScalars`) and zone `sharePct`.
  `get_field_status` returns per-zone rows and `zoneCount`. `buildObservation` returns a per-field
  `zones` array with `weightSharePct`, stand stage/GDD, `status` and `history`.
- **Ledger / NAV settlement** — the commit posts no cash and no ledger entry. Zone soil and
  yield potential enter NAV later through `zoneCropValues` (see stage 11).

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass (one registry entry each, closed schema, no placeholder/shadow) |
| Reachable | pass (phase `*`, no prerequisite) |
| Executed | pass for commit; reader returns persisted truth |
| Effective | partial — zone identity and `yieldPotentialPct` are used by `plantZone`, but zone soil does not roll up to field soil |
| Observable | pass (`get_management_zones`, `get_zone_detail`, `get_field_status`, observation) |
| Settled / durable | pass (zone arrays and histories survive the tick; invariants re-check them) |
| Repeatable / economical | not re-probed |

## Findings

- **L-01** — no `standard` ruleset selection exists any more; the bit-identical comparison the prompt
  asks for is only a structural property of optional field keys.
- **F-01** (High) — `rollupSoilWeighted` has no production caller: zone soil is never folded into
  `field.soil`, so field-level soil reads and the soil-quality NAV bucket ignore per-zone soil.
- **F-04** (Medium) — `zone.soilWaterMm` is written by irrigation (`water-rights.ts`) and read by
  `buildObservation`, but `ZoneState` does not declare it and invariants do not check it.

