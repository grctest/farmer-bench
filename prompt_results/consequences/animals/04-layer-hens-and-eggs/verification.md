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
- `src/farmbench/engine/care.ts` — file is unreadable in this environment
  (filesystem I/O error); `careStatus` was not found by grep. Its documented
  behaviour is treated as **unverified**, not as a defect.
- `src/farmbench/engine/scenario.ts` and `catalog/data/animals/animals.json` are
  referenced but unreadable here, so opening `H-001` (60 layers, 126 days) is
  **prompt-supplied**, not re-verified.
- Sale-side egg multipliers (`eggShellQualityMultiplier`, `eggHousingPremiumMultiplier`,
  `eggLotShellMultiplier`) were not read.
- Disease → standstill → depopulation indemnity and NAV posting were not re-read.

## Evidence-class summary
source-verified: chore/egg/floor-egg/cold-chain/grade mechanics and reserve tiers.
committed-artifact: within-herd prevalence, egg-lot contamination disposal, spent-hen outlet.
runtime-probed: none.
historical: opening flock composition, prior-audit context (none present).
