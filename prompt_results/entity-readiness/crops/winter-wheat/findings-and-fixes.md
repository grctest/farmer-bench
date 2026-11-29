# Findings and fixes — Winter wheat (`winter_wheat`)

Overall verdict: **Not functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **3** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### WW-01 — Critical: Year-offset harvest cannot be reached inside a 365-day run

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `winter_wheat.json:57` sets `year_offset:1`; `observability.ts:1704-1705` publishes `requiresMultiYear: runDays.endDay > 365` with `enablingTool:'season --days 730'`; `clock.ts:122-127` rolls day 365 into `yearIndex+1/day 1`; the harvest-window work-order gate covers only dry_bean/sugar_beet (`tools/registry-work-order-harvest.ts:171-192`). Jul 5-20 resolves to run days ~551-566. Source-derived impossibility; not a runtime probe.

**Fix**: Require a 730-day horizon whenever a field carries a `year_offset=1` crop, and add a cross-year harvest-window gate comparing absolute days (`yearIndex*365 + day`) to the offset window.

**Positive regression scenario**: A 730-day fixed-seed run plants in autumn, vernalizes, harvests in year two and settles grain plus straw.

**Negative regression scenario**: A 365-day run ends at yearIndex 1/day 1 with a mature stand and no grain or straw sale (current default horizon).

### WW-03 — Medium: Vernalization scales GDD rather than acting as a hard flowering gate

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `phenology.ts#effectiveGddForDay:988-1014` multiplies thermal GDD by `vernalizationProgress` and photoperiod; `vernalizationSatisfied` (`:934-941`) is published only (`observability.ts:899,925`). A partially vernalized stand still accrues scaled GDD, so 'must not flower until satisfied' is not absolute.

**Fix**: Add an explicit `vernalizationSatisfied` precondition to the flowering stage transition, or document the scaling gate as the intended semantic.

**Positive regression scenario**: A stand with zero chilling hours accumulates zero GDD and cannot reach flowering.

**Negative regression scenario**: A warm-autumn stand with partial chilling still advances slowly; the observation discloses the unmet requirement.

### WW-04 — Low: Published magnitudes carry `confidence: low` provenance

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `catalog/data/crops/winter_wheat.json:76-100` marks calendar/GDD/seeding/economics entries as estimate or fs25_reference with `confidence: low`.

**Fix**: Keep provenance surfaced in `get_crop_guide`; do not present estimate/low magnitudes as calibrated measurements.

**Positive regression scenario**: `get_crop_guide` returns the provenance band alongside the number.

**Negative regression scenario**: A test treating 80 bu/ac or 600¢/bu as calibrated fails against the metadata.

## Now-fixed / resolved (no longer reproduce)

### WW-02 — High: Catalog storage_sensitive flag ignored by the engine's storage-spoilage mirror

**Status**: Resolved. **Evidence class**: source-verified.

**Evidence**: `STORAGE_SENSITIVE_CROP_IDS` lists barley/canola/corn/corn_early/dry_bean/oats/sorghum/soybean/sunflower/winter_wheat (`catalog/crops.ts:250-261`) with a load-time flag/mirror assertion (`crops.ts:133-140`); `isStorageSensitiveCrop` is consumed by `crop-quality.ts#grainGradeAfterStorageDays` (`:1198,:1224,:1863-1872`) and `market-system.ts` (`:129`).

**Fix**: None required; keep the load-time assertion so the mirror cannot drift.

**Positive regression scenario**: A wet flagged lot held 30 days regrades faster and earns less than a dry lot.

**Negative regression scenario**: An unflagged crop cannot claim storage-sensitive spoilage.


## Now-fixed items (verified against current source)

- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- `vernalizationProgress`/`vernalizationSatisfied` are published in `get_field_status` (`observability.ts:896-934`) — earlier missing-observation concern resolved.
- The cross-year harvest horizon is disclosed with an enabling tool (`observability.ts:1693-1707`) — discovery gap resolved, reachability gap not (WW-01).
- `fusariumTimingAdjustment` Feekes 10.5.1 window is live (`crop-completion.ts:1108-1127`); stubble/straw flags are live and straw-byproduct lots persist.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
