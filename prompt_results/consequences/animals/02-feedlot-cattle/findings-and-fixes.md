# Findings and fixes — feedlot cattle

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## FEED-01 — High

**Finding.** `src/farmbench/engine/grazing.ts#manureHandlingEconomics` is a pure helper with no caller; its own comment states it is "unposted — the tick keeps booking manure kilograms only." `penManureKgPerDay` accrues `HerdState.manureKg` in `advanceHerdForTick`, but there is no `manage_livestock action=remove_manure` handler that charges equipment, haul, labour or a winter/setback block. `penManureZoneSpread` reaches soil only through `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` on the zoned commit path. Under the default `standard` ruleset, manure buildup has no remediation cost or liability, so a core feedlot consequence is absent. Source-verified.

**Fix.** Add a paid `manage_livestock action=remove_manure` handler that calls `manureHandlingEconomics` with state-derived `head`, `housing`, `storageDays`, `distanceKm`, `groundFrozen`, `snowCoverCm` and setback distances, posts `handlingCostCents` via `postLedgerEntry`, reduces `herd.manureKg`, and records a care stamp so repeated calls cannot double-charge an empty pen.

**Positive regression.** Accumulate manure over several nights, call `remove_manure`, and assert a posted cost, reduced `manureKg`, and a `care.recentTasks` stamp.

**Negative regression.** Call `remove_manure` twice without new accrual: assert the second call is refused or charges zero, and assert no caller-supplied `distanceKm` or `handlingCostCents` can lower the price below the engine-derived amount.

## FEED-02 — High

**Finding.** No animal-fire consequence exists. `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` has no fire event consumer for cattle, feed, pen or structure, and no paid fire repair action was found in `src/farmbench/tools/livestock/` or `src/farmbench/tools/registry/`. The prompt requires recording this explicitly rather than inferring fire from heat load. Source-verified gap, not a runtime claim.

**Fix.** Add a persisted `herd.fireDamage` seam consumed by `advanceHerdForTick` (health, condition, feed reserve write-down) plus a bounded paid `manage_livestock action=repair_fire_damage` that posts through `postLedgerEntry` and preserves residual damage in `conditionScoreHistory`.

**Positive regression.** Trigger a bounded barn/feed fire and pay repair: assert cattle/feed/structure losses, posted cost and a discounted `beefCarcassGradeForHerd` until recovery completes.

**Negative regression.** Pass a caller `fireDamage=0` after a real fire and attempt sale: assert persisted damage still discounts/refuses; assert a pen with no fire event incurs no charge.

## FEED-03 — Medium

**Finding.** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` handles `processor_queue` at line 219 through `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`, but `MANAGE_LIVESTOCK_ACTIONS` (line 2717 onward) omits `processor_queue`. An agent reading the advertised action enum cannot see the capacity gate or its `remainingToday` deadline before attempting delivery. Partial mechanic / hidden state, source-verified.

**Fix.** Add `processor_queue` (and any other dispatcher-only actions that should be agent-visible) to `MANAGE_LIVESTOCK_ACTIONS`, or publish a separate advertised action list consumed by `exportToolSchemas` so the enum matches `manageLivestock` dispatch.

**Positive regression.** Assert `exportToolSchemas()` exposes `processor_queue` with `horizonDays` and that a call returns `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis`.

**Negative regression.** Pass `dailyCapacityHead`/`usedToday` to the tool and assert they appear in `ignoredArgs` and cannot change the returned capacity.

## FEED-04 — Medium

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` is gated to `rulesetId === 'realism_v1'` or an explicit `enableDisposalCompounding` flag. Under the default `standard` identity of this audit, `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN` and the compounding outbreak probability have no nightly caller; only `chooseDisposalMethod` posts a disposal fee. Hidden-state limitation, source-verified.

**Fix.** Enable compounding under `standard` with a bounded cap and single-writer guard keyed by death movement id, or publish the disabled state explicitly in `get_herd_status` so an agent is not misled about an uncollected carcass.

**Positive regression.** With compounding enabled, leave a dead steer past `DISPOSAL_COMPOUND_DEADLINE_DAYS`: assert a single capped fine and `chooseDisposalMethod` stops further charges.

**Negative regression.** Under `standard`, assert repeated Night calls post no fine and no duplicate liability; assert no duplicate posting on replay.

## FEED-05 — Medium

**Finding.** Pen-wide BRD propagation at the default `herd` detail is an aggregate hazard multiplier in `advanceHerdDisease`; `advanceAnimalsSeir` is invoked only from `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` for `cohort`/`individual` detail via `src/farmbench/engine/run-config.ts#resolveLivestockDetail`. One sick steer is not an individually tracked source for pen-mates in a default run. Partial mechanic, source-verified.

**Fix.** Add a persisted aggregate exposure term in `advanceHerdForTick` for `herd` detail (disease severity × pen density) that feeds `diseaseMortality` in `settleMortality`, leaving the detail-tier SEIR path unchanged.

**Positive regression.** Under `herd` detail, introduce one diseased steer and assert pen health/mortality hazard rises and a quarantine warning appears.

**Negative regression.** With no disease and a clean pen, assert no exposure term and no change to baseline `standard` state; assert detail-tier results remain identical.

## Verified as current (not findings)

- `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd` derives grade from persisted weight, ration, health and disease; caller `grade` args are in the ignored list at `src/farmbench/tools/registry/markets.ts#marketsToolEntries`.
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` refuses on quarantine, welfare below floor, under/overweight and past slot; `processorCapacityGate` bounds daily head.
- `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `#livestockResidueTest` and `#livestockSaleGate` are consumed by live sale, product sale and processing before any cash moves.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` and `#UNSOUND_LOT_GRADES` block condemned/cull grades at donation and neighbour-sale outlets.
- `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` and `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` make caller clear flags inert.
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` enforces integer head and value-conservation invariants.
- `src/farmbench/engine/market-system.ts#settleDueProcessing` cashes due processing receivables once from persisted `scheduled` items.
- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` gates `herd-health-programme.ts#runHealthDiagnostic`, so a fridge excursion can leave zero effective coverage.
