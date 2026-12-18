# Findings and fixes — field zones

Re-derived from current source snapshot `4c62961e3`. All findings are **source-verified**; no finding is runtime-probed. Severity: 3 Medium, 4 Low (no Critical/High).

## ZONE-A — Medium [source-verified] — `zoneStandPlanterParity` has no live caller

- **Where:** `src/farmbench/engine/crop-zones.ts:603-625` (`export function zoneStandPlanterParity`). Grep over `src/**/*.ts` finds no reference outside its definition; tests are not evidence of a production caller.
- **Why:** a stand/planter parity check that nothing calls is not an implemented guard. The zonal plant effect (`crop-zone-commit.ts:842-952`) writes `populationFactor` but never checks that the realized stand's `targetPlantsPerAcre`/`planterDepthIn`/`downForcePsi` match the plan, so a mismatch between planned and planted zone state can pass silently. Advertised capability is dead (High-adjacent) but the affected action is a secondary quality guard, hence Medium.
- **Exact fix:** in `crop-zone-commit.ts`, within the `plant` case immediately before `plantZone(...)`, compute the expected triple from the work-order `effectData`/catalog plan and call `zoneStandPlanterParity({ stand, expected })`; on `false` return a `ZONE_PLANTER_MISMATCH` refusal naming `activate_work_order`, without mutating state. Publicize the code in `ToolResultCode` and a rejection sentence. If the guard is intentionally not wanted, delete the exported helper and its `lat.md` mention instead.
- **Positive regression:** a work order whose planter depth cannot realize a zone's population target is refused with `ZONE_PLANTER_MISMATCH` and unchanged state hash.
- **Negative regression:** a matching planter/stand triple plants exactly as today (same zone stands and lot ids).

## ZONE-B — Medium [source-verified] — zone re-plan discards the mirrored field history

- **Where:** `src/farmbench/engine/field-zones.ts#createFieldZones:502-524`. It computes `mirrored = withFieldZoneHistories(field, zoneHistoryContributionsFromZones(field.zones ?? []))` and uses `mirrored.zoneHistories` to seed the new store, but the returned field spreads `...candidate`, so `mirrored.fieldHistory` is thrown away.
- **Why:** `define_management_zones` is callable repeatedly (phase `*`). On a field that already has zone history, re-planning rebuilds `zoneHistories` from the old zones' `priorCropHistory` while `fieldHistory` stays at its pre-commit value. Readers of field history (rotation advisories, `rotationDiversityAdvisory`, `get_field_status` history views) can then disagree with `plantingRotationQuality`, which prefers the zone store (`field-history.ts:643-647`). Hidden state / material agent friction (Medium), not a crash or money mint.
- **Exact fix:** in `createFieldZones` (`:517-523`), add `fieldHistory: mirrored.fieldHistory` to the committed field object (alongside `zones`, `zoneHistories`, `zoneSoils`), and assert the merge equality in `state/invariants-extra.ts#assertHistoryAndGradedLots` (see ZONE-C). Seed `zoneHistories` from the committed zone ids rather than stale contributions where a zone id is removed.
- **Positive regression:** after re-planning an already-zoned field, `fieldHistory` equals `mergeFieldZoneHistoriesToField(field.zoneHistories)` and `plantingRotationQuality` matches the field-level rotation advisory.
- **Negative regression:** a first-time zone commit on a zone-less field leaves `fieldHistory` byte-identical to the opening state (standard determinism preserved).

## ZONE-C — Low [source-verified] — no field/zone mirror invariant

- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:2327-2375` checks field-history cap/order/dedup and each zone series cap/order/dedup, but never asserts `fieldHistory == mergeFieldZoneHistoriesToField(zoneHistories)` on a zoned field.
- **Why:** a structurally valid but stale `fieldHistory` (ZONE-B) survives every invariant sweep; tampering or a missed mirror write is invisible until an agent notices contradictory reads.
- **Exact fix:** import/re-implement `mergeFieldZoneHistoriesToField` in the invariant module (or add a small local comparator) and, when `field.zones?.length > 0` and `Object.keys(field.zoneHistories ?? {}).length > 0`, throw `TypeError` if the deduped, sorted, ≤4 merged series differs from `field.fieldHistory`. Keep the check gated so zone-less states pass trivially.
- **Positive regression:** after a zoned harvest, an invariant sweep confirms field and merged zone series agree.
- **Negative regression:** injecting a stale field history entry into a zoned state fails `assertStateInvariants` with `INVARIANT_VIOLATION`, and the offending tool call returns unchanged state.

## ZONE-D — Low [source-verified] — `zoneSpray` symbol absent; binding path is differently named

- **Where:** no `zoneSpray` function exists in `src/**/*.ts`. The spray-zone binding actually runs through `tools/registry-work-order-zones.ts#resolveZoneRequest`/`#acresForZoneCreate:218`, with `FieldState.zoneSpray` (`field-state.ts:169`) as the persisted plot map and `spatial-nutrients-spray-health.ts#applySprayToZones` as the effect.
- **Why:** the prompt/documentation names a helper that does not exist; an auditor or maintainer looking for the zone-spray binding will not find it, and drift between the advertised and real symbol is a localized documentation/naming defect. The functional gate itself is live (`registry-work-orders.ts:2208-2229`).
- **Exact fix:** either add a named `zoneSpray(state, fieldId, zoneIds, order)` wrapper in `registry-work-order-zones.ts` that delegates to `resolveZoneRequest` + `checkZoneSprayBlocks` and have the spray handler call it, or update `lat.md` references to name `acresForZoneCreate`/`resolveZoneRequest` explicitly. Prefer the wrapper for a single authority.
- **Positive regression:** a zone-targeted spray call binds exactly the requested `zoneId`s in `zoneProgress` and refuses a PHI-blocked zone with `LABEL_VIOLATION`.
- **Negative regression:** a whole-field spray on a heterogeneous field still produces the `MIXED_FIELD_USE_ZONE_TOOL` notice and does not acquire zone ids.

## ZONE-E — Low [source-verified] — rollup helpers are readers, not settlement authorities

- **Where:** `field-zones.ts#rollupZoneScalars:254` and `#fieldZonesYieldFactor:175` are called only from `describeFieldZones:554-555`. `harvestZone` (`crop-zones.ts:1384-1394`) prices lots from zone-stand state; `zoneCropValues` (`zone-nav.ts:66-68`) explicitly avoids reapplying the yield factor.
- **Why:** the prompt wording ("roll per-zone yield and quality into the field lot and sale") implies these helpers are on the settlement path; in source they only shape the `get_management_zones`/`get_field_status` readout. Materially misleading helper description (Low), not an economic exploit — the intended value still reaches lots via `plantZone` → `harvestZone`.
- **Exact fix:** update the doc comments on `fieldZonesYieldFactor`/`rollupZoneScalars` (and any `lat.md` claims) to say "reader-side rollup; per-zone yield reaches settlement through `plantZone` and `harvestZone`", or wire `rollupZoneScalars` into `settleZonedHarvest` only if a single field-level lot is intended (it is not — one lot per zone is by design).
- **Positive regression:** a zoned harvest still mints one lot per zone at state-derived price; `describeFieldZones` still reports the acres-weighted yield factor and scalars.
- **Negative regression:** `standard` state with no `zones` returns yieldFactor 1 and null scalars with no NAV change.

## ZONE-F — Medium [source-verified] — 8,000¢/acre soil-quality NAV bucket ignores `zoneSoils`

- **Where:** `scoring.ts#environmentalQualityBreakdown:579-626` iterates `state.fields[].soil` only; `field-zones.ts#rollupSoilWeighted:197-241` has no caller outside its own file; `createFieldZones:515` seeds each zone soil as a copy of `field.soil` and `scenario.ts#openingZoneSoilsForField:381-407` deliberately offsets P/K "without touching the field mean".
- **Why:** per-zone lime/nutrient/OM work is persisted in `field.zoneSoils` and drives biological yield (`crop-zone-commit.ts:1181,1520,1635-1650`), but the live NAV soil-quality adjustment always reads the whole-field mean. For zoned ground the advertised soil-quality NAV signal cannot reflect the entity's own zone differences — an economically material observability/valuation gap (Medium), not a double-count or money mint.
- **Exact fix:** in `environmentalQualityBreakdown`, when `field.zones?.length > 0 && field.zoneSoils !== undefined`, compute the per-zone `soilQualityFactor` (same N/P/K sufficiency, compaction, deepCompaction, stone formula) and accumulate `Σ zone.acres * SOIL_QUALITY_CENTS_PER_ACRE * (zoneFactor - 1)` using `Object.values(field.zoneSoils)` keyed by `field.zones[].id`, clamped 0.5–1.1; otherwise keep the existing `field.soil` path byte-identical. Add a `zoned: true/false` marker to the breakdown for auditability.
- **Positive regression:** liming one zone raises that zone's pH factor and increases NAV by the bounded per-acre amount without changing the other zones' value.
- **Negative regression:** a zone-less state (or zoned state with no `zoneSoils`) produces exactly the current `computeNav` total and standard hashes.

## ZONE-G — Low [source-verified] — `microclimateForField` unwired

- **Where:** `src/farmbench/engine/crop-zones.ts:1731-1743` (`microclimateForField`) has no caller; its constituent helpers (`weather.ts#frostPocketOffsetForProfile`, `crop-zones.ts#activeEventSeverity`, `#HAIL_EVENT_INTENSITY`, `#dynamicWaterFilledPoreSpace`, `#floweringHeatGroup`) are live in agronomy and observation.
- **Why:** an exported microclimate helper without a caller is a potential source of drift (an agent-facing reader could quote a different microclimate than settlement uses). Localized helper drift (Low).
- **Exact fix:** call `microclimateForField` from `observability.ts#getFieldStatus` to publish one zoned microclimate block, or remove the unused export. Keep settlement on the existing live helpers.
- **Positive regression:** `get_field_status` for a zoned field shows a frost/hail microclimate block whose values match the agronomy kill gates.
- **Negative regression:** a zone-less field's status is byte-identical (no additive block).

## Resolved since prior audit

No file under `src/farmbench/engine/` changed between the prior snapshot `04d291f4c` and current `4c62961e3`, so no finding was fixed by a code change in that interval. The following are **re-derivation corrections or confirmations** rather than code resolutions:

- **Historical ZONE-B (zone history lag via `withZonedHistory`)** — resolved by re-derivation: `withZonedHistory`, `rotationPenaltyForZonedStore`, `rotationPenaltyForZoneHistory`, `withFieldAndZoneHistory`, `withFieldAndZoneHistoryOncePerCropYear`, `mergeZonedStoreToFieldHistory`, `historyForZone` and `field-zones.ts#appendZonedHistory` have **no production callers**. The live writer is `crop-zone-commit.ts#mirrorHarvestZoneHistories → withFieldZoneHistories`, which writes `zoneHistories` and the merged `fieldHistory` together. The real mirror defect is the separate ZONE-B above (discarded `mirrored.fieldHistory` at re-plan).
- **Historical ZONE-A and ZONE-C** — reconfirmed open with the same evidence (`zoneStandPlanterParity` unwired; no mirror invariant).
- **Prompt caveat L-05 (unwired history helpers)** — confirmed broader than the single parity helper (list above plus `microclimateForField`), split across ZONE-A/ZONE-G and the ZONE-B re-derivation note.
- **Prompt caveat L-06 (ordering/dedup invariant)** — partially resolved: `invariants-extra.ts#assertHistoryAndGradedLots:2327-2375` does enforce zone-series cap, non-decreasing years and per-(crop,year) dedup; the missing check is mirror equality (ZONE-C).
- **Prompt caveat L-01 (private constants)** — resolved for all prompt-cited zone constants: `FIELD_ZONES_MIN/MAX`, `ZONE_YIELD_POTENTIAL_MIN/MAX`, `ZONE_ACRES_TOLERANCE` (`field-zones.ts:31-41`), `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (`soil.ts:404`), `SOIL_QUALITY_CENTS_PER_ACRE` (`scoring.ts:406`), `DEFAULT_TILE_SYSTEM` (`tile-drainage.ts:70`), `LEASE_INSTALLMENT_DAYS` (`lease-engine.ts:41`), `LEASE_NOTICE_DAY` (`lease-shared.ts:12`, re-exported), `RENT_RENEGOTIATION_EXPIRY_DAYS` (`lease-engine.ts:1075`), `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:250`), `MAX_OBSERVED_NOTICES`/`NEAR_TERM_DEADLINE_DAYS` (`observe-views.ts:30,33`) are all exported.
- **Prompt source-current note (renegotiation/notice helpers)** — confirmed live: `request_rent_renegotiation` → `renegotiateLeaseRent`, 14-day expiry via `expireRentRenegotiationsForState` (`finance/obligations-night.ts:401`), and `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` re-exported by `leases.ts` and used by `renewLeasesOnNoticeDay`. None is recorded as dead or advisory-only.
