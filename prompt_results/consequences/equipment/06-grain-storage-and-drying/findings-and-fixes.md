# Findings and fixes — grain storage and drying

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## High

### F-06-01 — No dust-explosion consequence path (High)

Finding: `STRUCTURE_DAMAGE_EVENT_IDS` includes a generic fire entry, but no dust, dust-explosion, or explosion-to-structure/lot/worker/liability seam exists; overfilled or neglected dry grain carries no combustion-by-dust consequence.

Exact file/symbol: `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`.

Fix: Add a dust-load state per grain structure, a bounded explosion/damage function, and a live Night/tool caller spreading bounded condition loss, lot loss, worker exposure, and liability; wire an observation with cause, severity, and enabling repair/cleanup tool.

Positive regression: Maintain high dust (skip cleaning) near ignition; verify bounded structure/lot/worker/liability mutation posts once and is observable.

Negative regression: Keep bins clean and aerated; verify no explosion path fires and economics match the clean baseline.

### F-06-02 — Bin-entry safety gate has no live enforcement caller (High)

Finding: `binEntryAllowed` correctly gates oxygen below 19.5%, crusted grain, harness, and standby observer, but no public tool or Night caller was found enforcing it before confined-space work, so silo crust/O2/entry hazard is advisory-only.

Exact file/symbol: `src/farmbench/engine/drying.ts#binEntryAllowed`.

Fix: Bind the gate to the tool path that authorizes bin/silo entry work; refuse or reroute entry on failure with a persisted incident/availability effect and an actionable notice.

Positive regression: Attempt entry on crusted low-O2 grain without harness/observer; verify refusal plus incident/availability state.

Negative regression: Enter with safe O2, no crust, harness, and observer; verify work proceeds with no incident.

## Medium

### F-06-03 — No dryer-asset fault or repair seam (Medium)

Finding: Drying authority is correctly engine-owned (`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`), but with no dryer asset id there is also no breakdown, service, fuel-supply, or repair path, so drying capacity can never fail or starve.

Exact file/symbol: `src/farmbench/engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `src/farmbench/engine/drying.ts#planDryerBatch`.

Fix: Model dryer availability/service state with a bounded breakdown hazard and paid repair/fuel path that caps `acceptedBu` and overflows the remainder to wet holding or commercial drying.

Positive regression: Fail dryer mid-window; verify overflow stays wet, clocks advance, and no phantom drying occurs.

Negative regression: Service dryer and dry in-window; verify full accepted batch at published cost.

### F-06-04 — Pest and spill seams are constants without population or cleanup paths (Medium)

Finding: Prep/bait multipliers (`BIN_PREP_MULTIPLIER_BAITED`, `BIN_PREP_EMPTY_FRACTION`, vermin multipliers) price passive risk, but no rodent/insect population, prior-crop residue contamination, or grain spill containment/cleanup cost seam exists.

Exact file/symbol: `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `src/farmbench/engine/drying.ts#openAirExposureLossBu`.

Fix: Add bounded pest-pressure and spill states with Night spread, paid cleanup/bait/prep recovery, and buyer refusal for contaminated lots.

Positive regression: Skip bait/cleaning and spill grain; verify pest/contamination persistence and refusal.

Negative regression: Bait, clean, and contain spills; verify baseline multipliers and no refusal.

## Low

### F-06-05 — Heat-damage input ceiling is caller-supplied temperature (Low)

Finding: `heatDamageShare` takes caller `dryingTempC`, but only `effectiveDryingAirTempC` from persisted dryer state can exceed the 60 C ceiling in practice; a direct engine-unit caller could still name a hot temperature outside the tool path.

Exact file/symbol: `src/farmbench/engine/drying.ts#heatDamageShare`, `src/farmbench/engine/drying.ts#effectiveDryingAirTempC`.

Fix: Document the tool-path invariant and add a dispatcher-level guard that only state-derived air temperature reaches the heat-damage seam.

Positive regression: Attempt hot-air dry via public tools; verify ceiling enforcement and bounded haircut.

Negative regression: Dry at/below ceiling; verify zero heat share.

## Verified as current (not findings)

- Wet-holding clocks, safe-moisture gating, and clock clearing (`wetHoldingClockAtHarvest`, `clearWetClockIfDry`, `safeStorageMoisture`).
- Throughput and batch caps (`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, `planDryerBatch`).
- Shrink, spoilage, mixing, heating, and mycotoxin math (`grainNightShrinkLoss`, `wetBinSpoilageBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `mycotoxinRiskIndex`, `effectiveGradeForLot`).
- Prep/bait multipliers and freshness (`BIN_PREP_FRESH_DAYS`, `binPrepSpoilageMultiplier`, `binPrepStampMatchesYear`).
- Failed-bin step, weather damage, flood protection, inspect/repair, Night advance (`FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `advanceInfrastructureNight`).
- Buyer, settlement, resale, ledger, NAV, and invariants (`assertLotSaleable`, `elevatorMoistureDisposition`, `settlementGradeAfterStorage`, `settledLotPriceCents`, `binMixingDockageCents`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`).
