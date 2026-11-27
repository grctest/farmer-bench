# Findings and fixes — dryland / water-limited stress farmer

Severity legend: **Critical** = run cannot be won or a required countermeasure is unreachable; **High** = competent agent is blocked or materially misled; **Medium** = physics/settlement drift with a real cost; **Low** = hygiene or discoverability. All fixes are proposals only — no code was changed.

Every finding states whether `agent-readiness-v2` already records it. Several v2 claims are **stale** in this tree; those are listed under "Corrections to the cross-relevance record".

## Ranked findings

### D1 — Critical — `winterise_irrigation` is an unactivatable dead end (NEW; not in v2)

- **Where:** `src/farmbench/tools/registry/field-work.ts#winterise_irrigation` (~:225-236) → `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (~:1278-1312) → `createOperationWorkOrder` (~:166-…, which never calls `maybeActivateCropWorkOrder`) → `src/farmbench/tools/registry-work-order-activation.ts:491-502` (`fleetCaps.has(order.operation)`), catalog `src/farmbench/catalog/data/equipment.json` (only `irrigation_pivot → irrigate_run`). The correct completion helper `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion:593-615` is called from `src/farmbench/engine/crop-completion.ts:1121-1122` but no order can reach it.
- **Evidence:** `probe3.ts`: tool returns `OK` with `status:"proposed", machineId:null, operatorId:null`; `probe4.ts`: `activate_work_order(WO-001, machine_id, operator)` → `NO_CAPABLE_EQUIPMENT {"operation":"winterise_irrigation"}`; field `winterisedYearIndex` remains unset after day advance. Consequence: a right-bearing field cannot avoid `burstPipeOutcome` (65,000¢; `water-rights.ts:516,555-564`; wired at `agronomy.ts:534-578,1048-1080`).
- **Proposed fix (prose):** In `createWinteriseIrrigationWorkOrder`, do one of: (a) exempt `winterise_irrigation` from the fleet-capability gate in `registry-work-order-activation.ts:496` the way `custom_hire` is exempted, then route the created order through `maybeActivateCropWorkOrder(input, context, created, {requireRunnable:true})` so supplied `machine_id`/`operator` bind it; or (b) if winterisation is intentionally a zero-equipment action, call `applyWinteriseCompletion` directly in the tool handler with a synthetic completion clock and return the stamped field, removing the work order entirely; or (c) add a catalog machine capability `winterise_irrigation` to at least one owned implement. Whichever is chosen, add a regression: fresh run → `buy_water_right` → `winterise_irrigation` (with ids) → advance past day 280 with a cold snap → no `BURST_PIPE` charge and `field.winterisedYearIndex` set.
- **v2 relevance:** absent — grep for `winteris*`/`burst` in `agent-readiness-v2/**/*.md` returns nothing; this is a new finding relative to the v2 cross-persona snapshot.

### D2 — Critical — no survivable dryland year (already recorded)

- **Where:** `docs/reference/scripted-year-baseline.json:14-44`; `scripts/check-reference-year.ts`; `src/farmbench/engine/crop-completion.ts:925-936`; `src/farmbench/engine/finance/household-night.ts#householdDrawNight`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`.
- **Evidence:** committed baseline −5,549,834¢ / −5,007,120¢ / −4,858,164¢ (seeds 1/2/3), all `profitable:false`; live seed-1 run still pays 900,000¢ rent and loses ~$55.5k; `agent-readiness/implementation-status.md:183` says household $3,000/month + $225/acre rent exceed one 40-acre field's revenue; v2 crops-only F-03 measured `crops_only` −90,418.78¢. Dryland adds right 87,500¢/282,000¢ + well test 25,000¢ + tile 3,800,000¢ + frost 18,000¢ with no premium channel.
- **Proposed fix (prose):** requires external agronomic/economic data, not a local constant change. Set defensible household-draw, rent, and yield/revenue values (or a priced water-premium/drought-program channel), then add a profitability floor to `scripts/check-reference-year.ts` and validity gates and publish a fresh reference. Keep holding/forced-liquidation bases intact.
- **v2 relevance:** `agent-readiness-v2/README.md:21` (fixed-cost/yield calibration), `crops-only-farmer/findings-and-fixes.md#f-03`, `implementation-status.md:183`, v1 `findings-and-fixes.md#f2`.

### D3 — High — water right is mispriced by caller acres but grants the whole field (already recorded)

- **Where:** `src/farmbench/tools/registry/water.ts:79-92` (charges `acres × 1000`) vs `src/farmbench/engine/water-rights.ts#acquireWaterRight:187` (`acres: field.acres`).
- **Evidence:** `probe-main.ts`: "paid for 10 acres" → `costCents:87500`, granted `acres:40`.
- **Proposed fix (prose):** In `acquireWaterRight`, set `acres: Math.min(rightAcresFromCaller, field.acres)`, threading the validated `acres` from the tool into the engine; keep the check that requested acres ≤ field acres. Add a probe asserting paid acres == granted acres and that `WELL_CAPACITY_EXCEEDED`/`WATER_RIGHT_ACREAGE_EXCEEDED` scale correctly.
- **v2 relevance:** `agent-readiness-v2/land-expansion-leasing-farmer/stage-5-water-and-infrastructure.md` "Water-right `acres` is mis-priced (High, LE-13)".

### D4 — High — scheduled irrigation/fertigation bypass the water gate (already recorded)

- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts:249-262` (`schedule_irrigation`), `:278-302` (`schedule_fertigation`) call `createIrrigateWorkOrder` directly, unlike `src/farmbench/tools/registry/field-work.ts:132-160` which checks `failedInfrastructureKinds` and `checkIrrigationFeasibility`.
- **Evidence:** code read; `probe-main.ts` scheduled order came back `queued` with `machineId:null` (no activation, no feasibility result in payload).
- **Proposed fix (prose):** Factor the failed-asset + feasibility + setback block of `irrigate_field` into a shared helper (e.g. `resolveIrrigationRequest(state, field, mm, acres, context)`) and call it from all three entry points; return `IRRIGATION_ASSET_FAILED` / feasibility codes and an `enablingTool:'irrigate_field'` hint on rejection. Make `schedule_fertigation` validate inventory and capacity for both passes before persisting either (also v2 PA-16).
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` LE-14 bullet "Scheduled irrigation/fertigation bypass the water gate"; `precision-agronomy-farmer/findings-and-fixes.md#pa-16`.

### D5 — High — Evening frost arm protects the wrong night (already recorded)

- **Where:** `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight:198` stamps `frostGuardOrdinal = now`; `src/farmbench/engine/agronomy.ts:894-895` tests `frostGuardOrdinal === now − 1`.
- **Evidence:** `probe2.ts`: arm at day 3 targeting day 4 → at day 4 `frostGuardOrdinal = undefined`, at day 5 `frostGuardOrdinal = 4`, `now = 5`. Also `FROST_PROTECTION_RESULT` notice absent after the night (needs runtime confirmation of which pass drops it).
- **Proposed fix (prose):** Make the ordinal semantics agree: either stamp `frostGuardOrdinal = now − 1` at Night, or change agronomy to compare `=== now` (and document that the guard applies to the current night). Add a regression that arms in Evening, advances to the target Night with a hard freeze, and asserts a frost-tender stand survives with the guard and dies without it. Independently, assert the resolution notice survives to the next morning observation.
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` LE-14 bullet "`manage_water_ops` still has an off-by-one" (lines 77-83, fix #3 at 112).

### D6 — Medium — low-flow well makes ordinary passes infeasible (recorded as calibration gap)

- **Where:** `src/farmbench/engine/water-rights.ts#wellCapacityMm:220-225`; catalog `src/farmbench/catalog/data/water/water.json` (`domestic_well` 150 LPM).
- **Evidence:** `probe-pure.ts`: 1.334 mm/day over 40 acres; 10 mm request → `WELL_CAPACITY_EXCEEDED`, 1 mm → OK. `probe-main.ts` reproduces.
- **Proposed fix (prose):** This is intended physics, but the *acquisition* path should tell the agent the consequence before purchase: include `deliverableMmPerDay` (computed from `source.maxFlowLpm` and field acres) in `buy_water_right` result data and in `get_water_status`, and surface it in the rejection `data` (already returns `remainingCapacityMm`). If 150 LPM is meant to be a stock-well rather than irrigation source, mark it as such in the catalog and offer a higher-flow source; do not change constants inside this test.
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` "well capacity ... makes a 150-LPM domestic well deliver ~1.3 mm/day over 40 acres, so normal passes are rejected and the right is functionally unusable at scale" (LE-13).

### D7 — Medium — pumping energy price hard-coded at settlement (already recorded)

- **Where:** `src/farmbench/engine/water-rights.ts:852-857` uses 11/10/12¢ literals; `WaterSourceLike.energyCostCentsPerKwh` (`water-rights.ts:23`) and catalog field are never stored on `WellCapacityState`.
- **Evidence:** `probe-pure.ts`: 1 mm over 40 acres costs 5¢ regardless of source; `buy_water_right` data has no energy price.
- **Proposed fix (prose):** Add `energyCostCentsPerKwh` to `WellCapacityState` and to the invariant that validates it; set it from `source.energy_cost_cents_per_kwh` in both `acquireWaterRight` and `defaultWell`; pass `well.energyCostCentsPerKwh` into `irrigationEnergyCostCents` at `applyIrrigateCompletion`. Add a metamorphic test that a higher-priced source posts a larger utilities debit for the same mm.
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` "Irrigation energy is hard-coded and under-priced (Medium, LE-13)" (lines 66-70, fix #2 at 107).

### D8 — Medium — tile drainage removes no water and outlet control is inert (already recorded)

- **Where:** `src/farmbench/engine/tile-drainage.ts#installTile:78-85`, `#dailyTileDrainageMm:103-112`, `#drainageTrafficabilityGain:183-187` have no callers; `tileBlowoutProbability:256-295` / `stormTileBlowoutProbability:302-336` accept `outletControl` but use `outletBlocked` (line 282); `setDrainageOutlet` writes `outletControl` at `water-operations.ts:308-336`.
- **Evidence:** grep call-site audit; `probe-main.ts` shows `install_tile` writes drainage and `outlet` writes `mode:"controlled"`, but no soil-water drawdown is observable.
- **Proposed fix (prose):** In the agronomy field pass (~`agronomy.ts:570-590`), after weather influx compute `excess = max(0, soil.waterMm − fieldCapacityMm)` and subtract `dailyTileDrainageMm(drainage, excess)` from `soil.waterMm`; use `drainageTrafficabilityGain` in the trafficability threshold instead of the separate `tileReopensField` shortcut, or delete one path. In `tileBlowoutProbability`, derive `outletBlocked` from `outletControl === 'controlled'` (or add a distinct controlled-mode term) so `manage_water_ops outlet` changes a real outcome. Add a regression that a tiled, controlled-outlet field drains faster and has different blowout odds than an untiled/free one.
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` "Tile engine helpers remain dead (Medium, LE-14)" and the `outletControl` clause in fix #3.

### D9 — Medium — variable irrigation is averaged, not per-zone (already recorded)

- **Where:** `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor:19-26`.
- **Evidence:** `probe-pure.ts`: factors 1.4 and 0.8 → 1.1; `probe3.ts`: three zones at 1.2 → whole-field 1.2.
- **Proposed fix (prose):** Either add a per-zone water adjustment to the field seam and apply it in `src/farmbench/engine/crop-zones.ts#advanceAllZones` so each zone's soil water differs, or rename the helper to `wholeFieldIrrigationFactor` and correct `lat.md/crops.md#Precision imagery and decision support` and `lat.md/land-water.md#Farm utilities` to say the multiplier is whole-field.
- **v2 relevance:** `precision-agronomy-farmer/findings-and-fixes.md#pa-5` (STILL OPEN).

### D10 — Medium — the documented ET-deficit/Ky yield curve is unwired (NEW)

- **Where:** `src/farmbench/engine/yield.ts#WATER_STRESS_KY:118-125`, `#kyForCropStage:130-141`, `#etDeficitYieldFactor:144-160` — no production callers (grep; only public barrels re-export). `src/farmbench/engine/yield.ts#waterStressFactor:40-45` likewise.
- **Evidence:** `probe-pure.ts` shows the helper works (`corn VT_R1, ETa/ETm=0.6 → 0.4`), but call-site search found no consumer; the live path is `agronomy.ts:981-986` uniform `waterQuality`.
- **Proposed fix (prose):** Thread stage identity and actual/potential ET from the agronomy water balance into `etDeficitYieldFactor` and multiply the result into `advanceFieldCrop`'s water quality channel (or the harvest quality product) for cropped fields; keep the existing `waterStress` channel as the bare-soil floor so no-op runs stay identical when no crop is present. Add a band test that a corn flowering-stage deficit yields a larger penalty than the same deficit at V6. If the Ky curve is intentionally not wired, remove the claim from `lat.md/crops.md#Yield and harvest`.
- **v2 relevance:** not recorded as such — v2 precision-agronomy PA-7 reports no information ROI but never traces `etDeficitYieldFactor`.

### D11 — Medium — exact hidden soil moisture is published in the base observation (NEW cross-cut)

- **Where:** `src/farmbench/engine/observe.ts#buildObservation:537` publishes `soilWaterMm: field.soil.waterMm` verbatim; contrasted with `lat.md/land-water.md#Farm utilities` and `lat.md/crops.md#Precision imagery and decision support` ("exact hidden moisture is never published", `src/farmbench/engine/sensor-irrigation.ts:4-7`).
- **Evidence:** `probe-main.ts`: `OBS soilWaterMm = [140]` at the same moment `sensorIrrigationAdvice` is documented to hide truth; `probe-pure.ts`: advice's noisy reading 27.7 vs hidden 25.
- **Proposed fix (prose):** Decide the intended contract: if soil moisture is meant to be hidden, publish a seeded noised value in `buildObservation` (reusing `sensorIrrigationAdvice`'s noise pipeline) and keep exact water for engine/settlement only; if it is meant to be public, update `lat.md/land-water.md#Farm utilities`, `lat.md/crops.md#Precision imagery and decision support`, and `sensor-irrigation.ts`'s header comment, and remove the "never published" wording. Add a prompt/telemetry scan regression asserting the chosen contract.
- **v2 relevance:** v2 scenario docs note `soilWaterMm` is in `get_field_status` (e.g. `crops-only-farmer/stage-1-orientation.md:13`, `regenerative-no-till-cover-crop-farmer/findings-and-fixes.md#rn-4`) but do not connect it to the hidden-truth design claim.

### D12 — Low — `inspect_pivot` grants free uniformity (recorded as part of LE-14)

- **Where:** `src/farmbench/tools/registry/field-work.ts#inspect_pivot` (~:245-270) accepts `uniformityPct` and writes it; `servicePivot` charges 6,000¢ for +8 points (`water-operations.ts:271-305`).
- **Evidence:** `probe3.ts`: pivot service 70 → 78 for a fee; `inspect_pivot {uniformityPct:60}` immediately set 60 (and would equally allow 100 for free).
- **Proposed fix (prose):** Treat `uniformityPct` as a metered observation only — do not write it to `field.pivotUniformityPct`; require `manage_water_ops action=pivot` (priced) to change the real value, with `servicePivot` as the single setter.
- **v2 relevance:** `land-expansion-leasing-farmer/stage-5` "inspect_pivot grants free full uniformity, defeating the priced servicePivot path".

### D13 — Low — water tools advertised at Night but mutations rejected (NEW)

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` declares `phase:'*'` (~:723); `availableToolsForState` (`src/farmbench/tools/registry.ts:431-438`) therefore lists it at Night; `invokeToolCore` rejects mutations with `PHASE_NOT_ALLOWED` on a Night session (`lat.md/simulation#Phase clock`).
- **Evidence:** `probe-main.ts`: `AVAILABLE[night] ... "install_tile:true" ...`, alongside false for the other water mutations.
- **Proposed fix (prose):** Change `install_tile` phase to `M/A/E` to match the dispatcher guard, or make the Night rejection a structured `PHASE_NOT_ALLOWED` with `lockedUntilPhase:'morning'` for all `phase:'*'` mutations so the agent is not advertised an impossible action.
- **v2 relevance:** not specifically recorded.

### D14 — Low — insurance claim codes and event gating mislead the agent (partly recorded)

- **Where:** `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting:245-340`; `src/farmbench/tools/tool-codes.ts` (handler codes not in canonical/boundary sets); `src/farmbench/tools/registry-types.ts#toolStatusForCode`.
- **Evidence:** `probe-main.ts`: `claim_prevented_planting` → `UNKNOWN_POLICY`; v2 risk-first RF-2 probe: with a real policy but no eligible event on seed 1 days 1–120 → `UNLINKED_EVENT`. RF-11 records these as `error` rather than `rejected`.
- **Proposed fix (prose):** Add a `DOMAIN_REJECTION_CODES` set (including `CLAIM_LATE`, `CLAIM_DENIED`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`) mapped to `rejected` in `toolStatusForCode`, and include `enablingTool`/`requires` fields in PP rejection data (`enroll_insurance`, `file_acreage_report`, active-event id). Wire `rmaClaimTimeliness`/Dec-10 cutoff into claim settlement and surface the deadline in `buildObservation` (v2 RF-5).
- **v2 relevance:** `risk-first-insurance-farmer/findings-and-fixes.md#rf-11`, `#rf-5`, `#rf-2` (money-faucet fix verified).

## Corrections to the cross-relevance record

| v2 claim | Current status from this audit |
|---|---|
| `buy_water_right`/`irrigate_field` commit an irrigation year with no day and crash the next tick (`README.md:21`, `crops-only F-01`, `pure-tenant N2`, `land-expansion stage-5 LE-13`, `lat.md/agent-readiness.md:15,47`) | **FIXED** in current code: `normalizeWater` writes both halves (`water-rights.ts:88-89`), `buy_water_right` now threads `state.clock.day`, and probes advanced ticks without throwing. `integrated-two-enterprise-farmer/findings-and-fixes.md:174` is the accurate note. |
| Scripted grain sale still rejected / zero crop revenue (`README.md:21`, crops-only N-01) | **Stale**: live seed-1 run reports `soldCropLots:1`, `cropSaleRevenueCents:439926`, `rejectedCropLots:0`. Profit is still ~−$55.5k (D2). |
| Scheduler night pass clobbers automation/water-ops notices (`integrated-two-enterprise-farmer/findings-and-fixes.md:11`) | Appears resolved — `scheduler/index.ts:959,961,1017` now rebuild from `working.*`. The missing `FROST_PROTECTION_RESULT` notice still needs a focused probe (D5). |

## Summary of what held

- All 15 water/drainage/frost tools probed are registered, provider-schema-addressable, and phase-available in Morning/Afternoon/Evening;Night exposes only reads (`probe-main AVAILABLE` lines).
- Rights, well testing, tile, outlets, power outage, infrastructure assets, irrigation, and frost arming all mutate real state and post real ledger entries; no probe crashed on a water action.
- Feasibility rejections are truthful and structured (`WELL_CAPACITY_EXCEEDED` with remaining mm; `IRRIGATION_ASSET_FAILED` for failed well/pump); `start_work_order` with `irrigate_run` redirects to `irrigate_field`.
- The sensor channel withholds exact truth, and soil-water stress reaches harvested yield through daily quality.
- Prevented-planting is bound to a real policy/event/acreage report (no caller-trusted mint).
- The burst-pipe charge is a wired Night ledger posting, not a dead helper.
- `lat.md/` was not modified. `lat check` could not run because the `lat` CLI is not installed in this workspace; no new graph references were added, so no graph validation change is required for this audit.
