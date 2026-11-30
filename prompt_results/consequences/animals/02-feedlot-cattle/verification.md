# Verification — feedlot cattle

## Execution statement

No public-dispatcher probe, `bun test`, lint, typecheck, `lat check`, full check chain, provider call or other runtime command was executed for this audit. Only files inside `prompt_results/consequences/animals/02-feedlot-cattle/` were written. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG or other result folder was modified.

## Source-derived checks performed

- Verified all 79 distinct source-symbol anchors listed in `prompts/consequences/animals/02-feedlot-cattle.md` resolve to real identifiers in the named files.
- Read the catalog `animals.json` entry for `feedlot`: units `0-60`, housing `pen`, 10 kg feed/40 L water per head, 4-6 month cycle, products `graded-carcass`/`manure`, 20 kg manure/head/day, and the CFO/open-lot facility ids `facility_beef_confinement_barn`/`facility_beef_open_lot` (committed-artifact).
- Confirmed the ration/thermal chain has live tick callers: `evaluateRation`, `rationSwitchPenalty` (via `livestock-husbandry.ts`), `assessBunkSpace`, `sizeWater`, `heatIntakeFactor`, `mitigateThermalLoad` (all via `livestock-tick.ts`), `stockWaterOutage` (via `tools/livestock/registry-livestock.ts:409`, `:1869`), `penConditionGainFactor` (via `livestock-tick.ts`).
- Confirmed `advanceHerdDisease` has a live Night caller in `advanceHerdForTick`; `advanceAnimalsSeir` is called only from `advanceHerdDetail` under finer detail; `advanceDisposalCompounding` is called from `finance/lifecycle-night.ts` but self-gates to `realism_v1`.
- Confirmed `manureHandlingEconomics` has no caller and is documented in-source as unposted; `penManureZoneSpread` is called from `crop-zone-commit.ts#applyPenManureZoneSpread` on the zoned commit path only.
- Confirmed the processor chain: `manageProcessorQueue` is reached from `manage_livestock action=processor_queue` at `registry-livestock.ts:219` but is absent from `MANAGE_LIVESTOCK_ACTIONS`; `send_to_processing` in `marketsToolEntries` derives `carcassGrade` via `beefCarcassGradeForHerd`, rejects unknown feedlot weight, calls `livestockSaleGate`, then `processorDeliveryAcceptance`, and ignores caller `grade`/`weight`/`capacity` args.
- Confirmed `lotFoodSafetyBlock`, `livestockResidueTest`, `lotConsumptionBlock` and `UNSOUND_LOT_GRADES` are consumed by product sale, depth processing and community/donation outlets.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md` and `CHANGELOG.md` as the implementation map; `plans/` and `deferred/` were not used as current truth.

## Year-boundary and replay assertions (source-based only)

- `withdrawalTicksRemaining` and `disease.daysRemaining` derive from absolute ticks/days, so a day-364 treatment or infection still blocks day-366 delivery until its end is reached.
- `processorUsageKey` is `${yearIndex}-${day}`, so slot usage resets on rollover while `treatments`, `disease`, `avgWeightKg`, `manureKg` and `vaccinations` persist.
- `appendHerdMovement` retains the earliest purchase row under `HERD_MOVEMENT_CAP`, preserving `arrivalStandstill` proof across years.
- `settleDueProcessing` selects items by `(dueYearIndex ?? yearIndex)*365 + dueDay <= now`, so a due item crossing year end settles exactly once from persisted `scheduled` state.
- `removeHeadAndValue` is integer-exact and value-conserving, so replay cannot double-credit head value; `processorPickupFromSale` carries `sourceHerdId`/`headAlreadyRemoved` to prevent re-removal.
- No helper reads wall-clock time; draw coordinates are seed/stream/herd/tick based. This is a source claim, not an executed replay.

## Run identity recorded

- Seeds `1`, `2`, `3`; ruleset `standard`; full observability; `herd` livestock detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon; 730 days for next-batch carry-over; `realism_v1` relevant only to `advanceDisposalCompounding` and zoned manure spread.

## What remains unverified

- No runtime evidence of dispatcher acceptance, provider schema validity, actual cash/NAV values, seed profitability, or a completed second-batch terminal state.
- No proof that a fixed-seed probe would realize the source-derived grading, refusal or capacity outcomes; the audit establishes wiring and guard logic only.
- No feedlot fire consequence was found; absence is established for current `src/` symbols only.
- Magnitudes for ration/density disease effects are source-derived formulas, not observed outcomes and not a profitability claim.
