# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard` (`realism_v1` for zoned-field claims);
standard diversified farm; observability `full`; livestock detail `herd`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365 days
(730 for clamp/root-cellar carryover). **Runtime not re-probed.** No dispatcher
probe was authorized, so no calls or hashes are recorded.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Catalog contains all three assets with the audited fields | pass | `equipment.json:749` (flower cutter), `:864` (potato harvester), `:891` (beet lifter) |
| Root harvest requires a scoped lifter | pass | `machine-capability.ts#machineCapabilityVerdict` root branch |
| Grain header/mower cannot cut flowers | pass | `application-constraints.ts#flowerHarvestHeaderAllowed`; `machine-capability.ts` flower branch |
| Potato cure/blight/early-lift caps | pass | `crop-quality.ts#potatoCureOutcome` |
| Sugar beet sucrose/tare bands and clamp multipliers | pass | `crop-quality.ts:253-273`, `:1527-1567` |
| Frost exposure bounded and regraded | pass | `crop-quality.ts#applyRootFrostExposure` |
| Root holding window + alert | pass (late alert) | `crop-quality.ts:382-463`; F8 |
| Flower cut window re-checked at completion | pass | `crop-completion.ts:1383-1397` |
| Flower cooler existence gate | pass | `crop-completion.ts:1442-1475` |
| Flower cooler capacity/linkage at harvest | **fail** | F3 |
| Clamp protection priced once | partial - bypassable | `storage.ts:279-370` vs `:2841-2858`; F1 |
| Clamp hold days consumed | **fail** | F2 |
| Potato outlet refusal consumed | **fail** | F4 |
| Stone strike posts repair + condition | pass | `crop-completion-harvest.ts:268-322` |
| Single price authority at outlets | pass | `market-sale-paths.ts#settledLotPriceCents` |
| Fire/spill seams exist for the fleet | pass | `machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `machinery.ts#recordMachineSpill` |
| Repair parts lead is 35/42 days | **refuted** | acquisition lead only; `repairPartsDelayDays` = 0/5/2 |

## Authorized probes

None. No dispatcher probe was run.

## Replay and year-boundary assertions

- Asserted in source: absolute-ordinal holding clocks, no clearing of
  `storageLossPct`/`cellarRotPct`/machine condition at day 365, once-keyed
  settlement ids. These are source assertions, not executed replay.
- Not executed: a 730-day clamp carryover replay, a dual-hook harvest replay,
  and a florist-demand year rollover. Recommendation: run these fixed-seed
  replays before ranking any claim about year-boundary durability.

## Non-re-probed statements

- All runtime behavior (seeded draws, breakdown rolls, frost nights, cooler
  failure, settlement amounts) is **not re-probed**; findings rest on source.
- No tests, lint, typecheck, `lat check`, full checks or live providers.

## Queries used

`potato_harvester_2row|beet_defoliator_lifter|flower_cutter` over
`catalog/data/equipment.json` and `src/farmbench`; `harvestQualityOverlay`,
`diggerTypeId|stoneStatePct|handHarvestHandling`, `clampCondition`,
`clampHoldDays`, `potatoOutletGradeDecision|POTATO_GRADE_OUTLET_ROWS`,
`flowerCoolingGate|flowerCoolerCapacityGate|flowerLotHoldingFailed`,
`rootHoldingWindowStatus|rootHoldingAlerts|applyRootFrostExposure`,
`advanceStoredCropQuality`, `cut_flowers`, `settleFloristDemand|disposeFlowerLot`,
`repairPartsDelayDays|SHOP_PARTS`.
