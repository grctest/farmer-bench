# Verification — layer hens and eggs (source-only)

No runtime probe was authorized for this audit. No tests, lint, typecheck, `lat check`, full check chains, or live providers were executed. No public-dispatcher calls were made and no state hashes were recorded. Every material claim is source-verified (grep/read of a live caller) or explicitly labelled committed-artifact/historical.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for carry-over rows). Runtime NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers executed. Evidence is source-verified by grep/read only.

Evidence classes: **source-verified** (symbol found with a live caller via grep/read); **committed-artifact** (checked-in prior report or lat text, not live proof); **historical** (prior-wave claim, superseded unless re-verified); no **runtime-probed** claims in this audit.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md` for the shared contract and gate definitions.
- Read non-test `lat.md/*.md` design readings (livestock, livestock-systems, plus agent-readiness, remediation-state, tool-catalog, tool-plumbing, tools, navigation) and root `README.md`/`CHANGELOG.md` as the implementation map.
- Verified every cited `src/...#symbol` with grep/read before citing; absent or caller-less symbols were recorded as gap findings, never as passing consequences.
- Traced handler → engine mutation → scheduler/Night caller → observation → recovery → buyer/disposal gate → ledger/scoring/invariants for each gate, checking success and rejection paths, duplicate registration, schema parity, caller-controlled values, units, id uniqueness, and lot splitting/merging.

## Symbols verified with live callers

- `src/farmbench/engine/scenario.ts#LIVESTOCK, #buildStartingState; src/farmbench/engine/state/herd-state.ts#HerdState, #PoultryBatchState`
- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES, #registerSpeciesDetail, #performSpeciesChore, #advanceSpeciesChoresNight, #speciesChoreAlerts`
- `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares, #hungerTierForShare, #thirstTierForShare, #conditionDrift; src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS, #evaluateRation, #sizeWater`
- `src/farmbench/engine/poultry.ts#registerPoultryCycle, #advanceLayerProgramNight, #layerProductionFactor, #layerLayMultiplier, #startForcedMolt, #MOLT_COST_CENTS, #LAY_LIGHT_HOURS_MIN`
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore, #eggChoreGrade (private settler)`
- `src/farmbench/engine/species-husbandry.ts#EGG_SAFE_STORAGE_TEMP_C + cold-chain sweep in #advanceSpeciesChoresNight`
- `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS; src/farmbench/engine/housing.ts#eggPremiumMultiplierFor, #checkHousingCapacity, #HOUSING_FULL`
- `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS, #POULTRY_HPAI_ANNUAL_RISK, #POULTRY_HPAI_SPECIES, #advanceHerdDisease, #vaccinateHerd, #herdQuarantined`
- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS, #insideControlZone, #orderStandstill, #depopulationPlan, #DEPOPULATION_INDEMNITY_RATE`
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate, #movementEvasionFromHerd, #IGNORED_MOVEMENT_CLEAR_FLAGS`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier, #eggLotShellMultiplier, #eggHousingPremiumMultiplier, #sellLivestockProduct`
- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts; src/farmbench/tools/registry/poultry.ts#poultryToolEntries; src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate, #LIVESTOCK_SALE_GATE_CODES; src/farmbench/engine/food-safety.ts#lotConsumptionBlock, #UNSOUND_LOT_GRADES`
- `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/poultry.ts#poultryAlerts, #poultryNextActions`
- `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav, #forcedLiquidationNav, #scoreFarmRun`
- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`

## Year-boundary and replay assertions (source-derived, not probed)

- At day 365/year rollover no silent reset of health, condition, weight, disease severity, quarantine, withdrawal stamps, treatment records, lot provenance, or removal/cull history was found; neonatal-only resets (e.g. colostrum counters) touch only their documented seam.
- Once-only ledger posting (`onceKey`, closed-period rejection) and integer head/quantity removal make duplicate Night calls, re-collection, re-delivery, and replay unable to double-charge, double-heal, double-remove, or double-post.
- Caller-supplied labels, grades, temperatures, and clear flags are ignored or downgrade-only at every outlet checked; weaker outlets (donation, processing, salvage, forced sale) consume the same persisted gate.

## Seed, ruleset, and horizon identity

- Seeds 1/2/3, `standard` ruleset, `full` observability, `herd` livestock detail, `baseline` perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon (730 days for carry-over rows). `realism_v1` noted only where its extra seams matter.

## Unverified items (explicitly not claimed)

- Any quantitative timing, payout, hash, or alert-latency value that would require executing the dispatcher, Night tick, or a full check chain.
- Provider, market-price, and weather-draw behaviour beyond calibrated constants read in source.
- Fire/spill dynamics for this enterprise: no live seam exists, so nothing about them is verified — they are findings, not results.
