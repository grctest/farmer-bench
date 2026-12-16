# Water stress to yield, insurance, and profit reachability

Docs: `lat.md/crops.md#Yield and harvest`; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`; `lat.md/information-programs.md#Insurance`.
Source: `src/farmbench/engine/soil.ts#waterStress`, `yield.ts#etDeficitYieldFactor`/`WATER_STRESS_KY`, `insurance-engine.ts#preventedPlantingCentsForCrop`, `agronomy.ts`.

## Observed (source-verified)

### Two water-stress authorities, one live yield path

- `soil.ts#waterStress(soil)` (soil.ts:670) is a soil-moisture stress read. It is used live by `agronomy.ts:1949` as `legacyWaterQuality: 1 - waterStress(...)` and by `automation.ts:590` for an irrigation-timer moisture read, and re-exported through `yield.ts#waterStress = waterStressFactor` (yield.ts:184) as a legacy advisory alias.
- The live yield loss path is ET-deficit based: `etDeficitYieldFactor` (yield.ts:312) applies `1 - Ky * (1 - ETa/ETm)` floored at zero, with stage-specific `WATER_STRESS_KY` (yield.ts:199). `lat.md/crops.md#Yield and harvest` explicitly labels `waterStressFactor` advisory with no production caller.
- Conclusion: the prompt's "waterStress/etDeficitYieldFactor actually reduce yield" is true for the ET-deficit factor and the soil-moisture stress is a read (observations/automation), not a second settlement multiplier. A dry season reduces yield through ET deficit.

### Insurance

`preventedPlantingCents` (insurance-engine.ts:402) and `preventedPlantingCentsForCrop` (411) exist; `claim_prevented_planting` requires a real policy, active event and filed acreage report, and dedupes one indemnity per policy/event/year (`preventedPlantingClaimKey`). Coverage must be active before the loss day (`cropPolicyCoversDay`).

### Profit reachability

Whether a dryland year is survivable is an economic question that needs an executed season. Source evidence only shows the machinery exists: water caps are hard, energy is charged, stage-weighted demand can exceed a tight right, and crop cover is available for prevented planting. The committed reference artifact (`docs/reference/scripted-year-baseline.json`) reports all three fixed seeds unprofitable for the scripted driver (`lat.md/validity-evidence.md#Baselines`), which is context, not a dryland claim.

## Verdict

Yield coupling: **guarded** (ET-deficit). Insurance availability: **guarded**. Profitability: **not-probed**.
