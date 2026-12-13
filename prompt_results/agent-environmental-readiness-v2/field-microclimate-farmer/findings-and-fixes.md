# Findings and fixes - field microclimate

Severity-ranked against the current tree. Evidence class: **source-verified** unless
stated. Runtime was **not re-probed**: no dispatcher probe, test suite or model provider
was used. Fixed setup for any future runtime check: seed 1, current ruleset, opening
scenario, 365 days.

Counts: **Critical 0, High 0, Medium 4, Low 4.**

| Id | Severity | Summary |
|---|---|---|
| FMC-01 | Medium | Harvest frost gate ignores field microclimate; field delegate is dead |
| FMC-02 | Medium | Fields acquired by lease/auction get no microclimate profile |
| FMC-03 | Medium | Live operational paths resolve field weather without the profile |
| FMC-04 | Medium | Default cell weather ignores the profile; profile-aware helper unwired |
| FMC-05 | Low | Frost-profile identity and hail/drift geometry use different hash bases |
| FMC-06 | Low | `set_field_microclimate` advertises a price and `latitudeDeg` it does not settle |
| FMC-07 | Low | Hail background branch ignores the hail-risk multiplier |
| FMC-08 | Low | Drydown window weather is regional; the cited aeration anchor is storage EMC |

---

## FMC-01 - Harvest frost gate ignores field microclimate; the field delegate is dead

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
  (779-811); `src/farmbench/tools/registry-work-order-harvest.ts` (535-542, 876-881);
  `src/farmbench/engine/weather.ts#frostHarvestGate` (1445-1492);
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (136-158).
- **Why:** `frostHarvestGateForField` is the field-level delegate (it even falls back to a
  perennial block's crop id), but `grep` finds no production caller. Both live harvest
  booking sites call `frostHarvestGate` directly with
  `dailyWeather(context.seed, state.clock.day).tMinC` (or
  `forwardHarvestForecastMinC` for sugar beet). The stand-risk path settles frost with
  `weatherForField` and `frostPocketOffsetForProfile`, so a low frost pocket can be
  losing stand quality while the harvest gate reports the regional minimum. Two fields
  under one sky get the same `FROST_RISK` and the same persisted `frostQualityRisk`.
- **Exact fix:** extend `frostHarvestGateForField(field, forecastMinC?, override?)` with
  an optional `{ seed, day, climate }` and resolve
  `weatherForField({ seed, day, fieldId: field.id, profile: fieldWeatherProfileForField(field), ... })`
  for `forecastMinC` when the caller has no explicit value; call it at both harvest sites
  instead of `frostHarvestGate`; keep `assertFrostHarvestGateParity` on the final verdict.
- **Positive regression scenario:** two fields, one `low-frost-pocket` and one
  `ridge-south`, on a 1 C regional night return different `FROST_RISK`/`qualityRisk`
  (the pocket gates, the ridge does not), and `get_field_status` local `tMinC` agrees with
  each verdict.
- **Negative regression scenario:** on a warm night (regional min > 5 C) both fields
  return `gated: false` exactly as today, and a field with an explicit override keeps the
  same bounded quality risk.

## FMC-02 - Fields acquired by lease or auction get no microclimate profile

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/scenario.ts#buildStartingState` (703-721) versus
  `src/farmbench/tools/registry/leases.ts` (518-529, 668-679) and
  `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (53-81, used at 495 and
  548/643); resolution in `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`
  (907-918).
- **Why:** the opening field is built with `microclimateForIdentity('F-001', lease.id, …)`,
  but every later field object omits `microclimate`. `fieldWeatherProfileForField` then
  returns elevation 0, frost 0, drydown 0, hail 1 and an id-derived location. The
  per-field differentiation that the lens is about silently disappears on expansion
  fields until the agent manually calls `set_field_microclimate` for each one. The readout
  does show `explicit: false` plus the enabling tool, so it is discoverable, but the
  default world is inconsistent: one catalog-profiled field and neutral newcomers.
- **Exact fix:** when a field is created in `leases.ts` and `land-auctions.ts`, set
  `microclimate: microclimateForIdentity(fieldId, parcelId, coherentMicroclimateIdentityEnabled)`
  (or a profile derived from the parcel's soil/features), so every field starts with a
  catalog profile like `F-001`.
- **Positive regression scenario:** leasing a second parcel yields a field whose
  `get_field_microclimate` row has a non-neutral profile (`explicit: true`) and a catalog
  id, and `hailRiskMultiplier`/`frostPocketOffsetC` differ from `F-001` for at least one
  seed.
- **Negative regression scenario:** a run that never leases keeps the exact opening state
  and hash; an agent-set profile is not overwritten by a later acquisition.

## FMC-03 - Live operational paths resolve field weather without the profile

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** direct `fieldWeather` callers lacking the profile:
  `src/farmbench/engine/crop-operations.ts` (1023), `src/farmbench/engine/scouting.ts`
  (114), `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop` (252),
  `src/farmbench/engine/crop-interventions.ts` (270, 310),
  `src/farmbench/tools/registry/field-work-advisory.ts` (306). Contrast
  `src/farmbench/engine/agronomy.ts` (2053-2058) and
  `src/farmbench/engine/observe-views.ts` (1616), which pass the resolved profile.
- **Why:** `fieldWeather` applies elevation/frost precipitation effects only when a
  profile is passed. The same field/day therefore gets different local temperature and
  rain from the spray-deposit, scouting, spray-stop and advisory paths than from the
  agronomy and observation paths. The agent plans sprays and scouting on one number and is
  settled on another; a frost pocket's wetter/colder read is lost exactly where the
  decision is taken.
- **Exact fix:** add one helper (for example `weatherForFieldState(state, field, day,
  seed, regional?)`) in `weather.ts` that resolves
  `fieldWeatherProfileForField(field)` and calls `weatherForField`; replace the six direct
  calls. For the advisory seven-day loop, resolve the profile once outside the loop.
- **Positive regression scenario:** for a field with `frostPocketOffsetC = -2.6`, spray
  drift deposit, scouting precipitation and the seven-day advisory all use the same
  `tMinC`/`precipMm` as `settleFieldWeatherAndSoil` for the same day.
- **Negative regression scenario:** for a field with a neutral profile the returned
  weather is byte-identical to today's `fieldWeather` output (the offset draws are
  unchanged).

## FMC-04 - Default cell weather ignores the profile; the profile-aware helper is unwired

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (646-662,
  1317-1324); `src/farmbench/engine/run-config.ts#microclimateGridCouplingEnabledFor`
  (360-364); `src/farmbench/engine/spatial/weather-field.ts#cellDelta` (250-305) and
  `#standardCellWeatherFor` (388-484).
- **Why:** `cellDeltaOptions` receives `locationM`, `relativeElevationM`,
  `hailRiskMultiplier` and `frostPocketOffsetC` only when the run config flag is true
  (default false). Without it the grid uses id-derived geometry, neutral profile and the
  legacy precip factor. Meanwhile `standardCellWeatherFor` already applies profile
  elevation/frost to cell temperature, profile hail shelter to the swath and the profile
  location to geometry - but it has no production caller (only
  `validity/authority-map.ts` lists it). The sub-field layer, where spatial variation
  should live, is thus opt-in and the ready helper is dead code.
- **Exact fix:** call `standardCellWeatherFor` from `updateDirtyChunks` (it already
  returns the structured cell inputs), or pass the resolved profile options to `cellDelta`
  unconditionally; keep the flag only as a disable switch if a determinism note is needed,
  and document any hash change for existing seeds.
- **Positive regression scenario:** with the flag off, two fields with different hail
  multipliers and frost pockets show different cell hail/temperature deltas on the same
  day, and the deltas match `standardCellWeatherFor` when called directly.
- **Negative regression scenario:** a neutral profile reproduces today's deltas
  bit-for-bit; enabling/disabling the flag changes nothing when the profile is neutral.

## FMC-05 - Frost-profile identity and hail/drift geometry use different hash bases

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/weather.ts#microclimateForIdentity` (807-830),
  `#fieldLocationFromId` (1530-1542), `#microclimateCentroidGapM` (832-841);
  `src/farmbench/engine/scenario.ts` (717-721);
  `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` (1019-1034).
- **Why:** the catalog profile hashes `${parcelId}:${fieldId}`, while the swath/drift
  centroid hashes `fieldId` alone unless `locationM` is explicit. `coherentMicroclimateIdentityEnabled`
  defaults false, so a field's frost pocket and its hail swath are unrelated by default.
  The gap is measurable via `microclimateCentroidGapM` but not corrected. An agent
  reasoning "this low pocket is also in the hail shadow" can be wrong; only a manual
  `set_field_microclimate` with `locationM` aligns them.
- **Exact fix:** use one identity basis - either derive `fieldLocationFromId` from
  `${parcelId}:${fieldId}` (resolving the parcel from state) or default
  `coherentMicroclimateIdentityEnabled` to true at opening - and record the determinism
  impact in the weather notes.
- **Positive regression scenario:** for an opening field, `microclimateCentroidGapM`
  returns 0 and the frost profile slot and hail geometry agree.
- **Negative regression scenario:** an explicit `locationM` set by the agent still wins for
  both; with the flag off, existing seeds replay exactly.

## FMC-06 - `set_field_microclimate` advertises a price and `latitudeDeg` it does not settle

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`
  (description 1008-1009, handler 1010-1091); `src/farmbench/tools/input-schema-fallbacks.ts`
  (`latitudeDeg` in `COMMON_TOOL_ARG_KEYS`, 908/1549).
- **Why:** the description says "Bounded and priced", but the handler only maps
  `field.microclimate`; it posts no ledger entry and touches no cash. `latitudeDeg` is
  accepted by the generated schema yet neither read nor returned in `ignoredArgs` (the
  data is `fieldId`, `microclimate`, `seed`). That contradicts the ignored-argument
  policy ("honoured, echoed, or rejected"), even under the provisional COMMON-key
  tolerance.
- **Exact fix:** either charge a stated profiling fee through `postLedgerEntry`
  (repairs/cash) and return it, or remove "priced" from the description. Read or echo
  `latitudeDeg` (it has no engine consumer today), or drop it from this tool's schema.
- **Positive regression scenario:** a set call returns the fee it posted (or no price
  claim), and a call with `latitudeDeg` returns it in `ignoredArgs`.
- **Negative regression scenario:** a call with only bounded attributes still updates the
  same profile fields and leaves cash unchanged when no fee is configured.

## FMC-07 - Hail background branch ignores the hail-risk multiplier

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/agronomy.ts` (1740-1754);
  `src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` (20-42);
  `src/farmbench/engine/weather.ts#hailDamageForField` (1601-1611).
- **Why:** in-band damage multiplies by the field's `hailRiskMultiplier`; the
  out-of-band branch prices `regional * 0.3` with no multiplier. A sheltered field
  (`0.75`) just inside the band can take less than an exposed field (`1.45`) outside it,
  and a ridge field's exposure is invisible when the swath misses. The code documents the
  asymmetry as intentional, but the agent-visible hail readout cannot explain it.
- **Exact fix:** apply the same multiplier (clamped so background stays below
  `HAIL_KILL_THRESHOLD`) to the background branch, or publish the two authorities
  separately with the multiplier named in both.
- **Positive regression scenario:** for one storm, a 1.45-multiplier field outside the
  swath takes at least as much intensity as a 0.75-multiplier field at the swath edge.
- **Negative regression scenario:** with a multiplier of 1 the background value is exactly
  `regional * 0.3` as today, and the young-stand kill invariant still holds.

## FMC-08 - Drydown window weather is regional; the cited aeration anchor is storage EMC

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`
  (657-668); `src/farmbench/engine/crop-completion-harvest.ts` (516-535);
  `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (1193-1208) and its
  aeration caller (2186).
- **Why:** the per-field drydown *rate* is applied, but the temperature/rain series over the
  maturity-to-harvest window comes from `weatherForRunDay`, not the field profile. A frost
  pocket's cooler nights and different rain do not slow that field's drydown. Separately,
  the prompt cites `aerationEquilibriumMoisturePct` as the drydown anchor, but that symbol
  is bin aeration EMC (air temperature + RH, consumed by the aeration action); it never
  reads the field rate. The feature is live; the anchor is stale.
- **Exact fix:** pass field-resolved weather (`weatherForField` with
  `fieldWeatherProfileForField`) into `estimateHarvestMoisture` for the drydown window;
  keep `aerationEquilibriumMoisturePct` documented under stored-grain aeration and repoint
  the design anchor to `harvest-moisture.ts#estimateFieldHarvestMoisturePct`.
- **Positive regression scenario:** two fields with the same drydown rate but different
  frost profiles settle different harvest moisture on the same day.
- **Negative regression scenario:** with both profiles neutral the settled moisture is
  identical to today, and bin aeration output is unchanged.

---

## Resolved / verified-correct since earlier audits (not re-reported)

- Microclimate read/write tools are registered (`get_field_microclimate` order 1.9,
  `set_field_microclimate` order 75.7) and the observation publishes implicit profiles
  with an `explicit` flag.
- Two live harvest callers return `FROST_RISK` with an override and enabling tool (the
  field-specific half remains FMC-01).
- `fieldWeather` is deterministic and seed-keyed; `hailDamageForField` clamps all inputs;
  `microclimateForIdentity` and `fieldLocationFromId` are pure.
