# Verification — layer hens and eggs

## Fixed identity
seed `1` (repeats 2, 3 intended), ruleset `standard`, opening scenario "standard
diversified farm", observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, horizon `365` days
(`730` for molt/lay-cycle and year-boundary claims). **Runtime was not re-probed**:
no fixed-seed public-dispatcher probe was authorized, and no tests/lint/typecheck/
`lat check`/provider were run.

## Verified from source (file:line)
- `species-husbandry.ts`: `SPECIES_CHORES` (:177), `performSpeciesChore` (:275),
  once-per-phase guard (:296-303), `collect_eggs` lot creation (:346-444),
  `eggChoreGrade` private (:90), `advanceSpeciesChoresNight` (:928), litter decay
  (:953), floor-egg patch (:852-925), cold-chain grade stepping (:1018-1063).
- `poultry.ts`: `floorEggDegradationFor` (:553), `collectableEggUnits` (:622),
  `broodinessSuppressionFor` (:595), `layerLayMultiplier` (:466), molt recovery
  (:667-683), `poultryAlerts` (:723), `poultryNextActions` (:878).
- `livestock-reserves.ts`: `conditionDrift` (:138), `dailyMortality` (:196),
  `hungerTierForShare` (:435), `thirstTierForShare` (:445),
  `allocateProportionalShares` (:513).
- `livestock-processing.ts`: `meatChickenGrade` (:891), `processorDeliveryAcceptance` (:964).
- `livestock-sale-gate.ts`: `BROILER_MIN_MARKET_DAYS` (:105), gate (:405),
  evasion fine (:88).

## Queries used (rg patterns)
- `export (function|const) (eggChoreGrade|advanceSpeciesChoresNight|performSpeciesChore|floorEggNightPatch|speciesChoreAlerts|guardianWalkReduction)|export const (EGG_SAFE_STORAGE_TEMP_C|EGG_WARM_HAIRCUT_DAYS|EGG_WARM_SPOIL_DAYS|EGG_STALE_DAYS|SPECIES_CHORES)`
- `eggChoreGrade|floorEggNightPatch|eggLotContamination|shellQuality|EGG_|collect_eggs|litterCondition|brooder`
- `careStatus|herdIsNeglected|daysSinceShear|daysSinceFed|penCleaningDueDays|recordCareTask`
- `export function (allocateSequentialShares|...)` in `livestock-reserves.ts`

## Could not verify
- ~~`src/farmbench/engine/care.ts` is unreadable~~ - **corrected in the enhancement pass:**
  the file is readable; `careStatus` is at `care.ts:402`, `herdIsNeglected` at `:456`,
  `penCleaningDueDays` at `:348` (source-verified).
- ~~`src/farmbench/engine/scenario.ts` and `catalog/data/animals/animals.json` are
  unreadable~~ - **corrected:** opening `H-001` is 60 layers at 126 days
  (`scenario.ts:228-242`, source-verified); the layer catalog entry is readable under
  `catalog/data/animals/animals.json`.
- ~~Sale-side egg multipliers were not read~~ - **corrected:** `eggShellQualityMultiplier`
  (`registry-livestock-sales.ts:225-274`), `eggHousingPremiumMultiplier` (`:284-298`) and
  the private `eggLotShellMultiplier` (`:218-222`) all read persisted lot/flock state
  (source-verified).
- Disease → standstill → depopulation indemnity settlement and NAV posting were not
  re-read end-to-end; `depopulationPlan` and `DEPOPULATION_INDEMNITY_RATE` exist
  (`livestock-reportable.ts:50,329`, called at `registry-livestock-followups.ts:529`)
  but the settlement path was not traced.

## Evidence-class summary
source-verified: chore/egg/floor-egg/cold-chain/grade mechanics and reserve tiers.
committed-artifact: within-herd prevalence, egg-lot contamination disposal, spent-hen outlet.
runtime-probed: none.
historical: prior-audit context (none present).

## Enhancement pass

Re-verified (source-verified): `FLOOR_EGG_COOP_TEMP_C` (`species-husbandry.ts:70,874`),
`floorEggDegradationFor` warm term (`poultry.ts:553,568-570`), egg-lot creation without
`holdingTempC` (`species-husbandry.ts:415-443`), the cold-chain default-to-safe read
(`:1030-1032`), `eggChoreGrade` privacy (`:90`), the `allocateSequentialShares` alias
(`livestock-reserves.ts:546-548`), `careStatus` (`care.ts:402`), opening `H-001`
(`scenario.ts:228-242`), `computeNav` (`scoring.ts:777`) and the egg sale multipliers
(`registry-livestock-sales.ts:218-298`).

Could not re-verify: runtime end-to-end dispatch and a 365/730-day terminal state
(runtime not authorized, not re-probed); the full depopulation-indemnity settlement path.

Queries used: `grep` over `src/farmbench` for `holdingTempC`, `allocateSequentialShares|
allocateProportionalShares`, `eggShellQualityMultiplier|eggHousingPremiumMultiplier|
eggLotShellMultiplier`, `disposeContaminatedEggs`, `careStatus`, `FLOOR_EGG_COOP_TEMP_C`,
`depopulationPlan|DEPOPULATION_INDEMNITY_RATE`; direct reads of `species-husbandry.ts`,
`poultry.ts`, `care.ts`, `registry-livestock-sales.ts`, `scenario.ts`.

Evidence-class summary of the pass: source-verified - all 4 findings and the corrected
stage claims; committed-artifact - none newly relied on; runtime-probed - 0;
historical - 0.
