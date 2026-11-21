# Constraint 6 — Yield and insurance

**Verdict: Partial.** Soil water stress genuinely lowers yield through daily crop quality; the headline ET-deficit/Ky formula is a published helper with no production caller, and prevented-planting cover is real but event-seed-gated and unusable on seed 1 within the probed window.

## Intent (design docs)

- `lat.md/crops.md#Soil` — `waterStress` converts soil water into a growth limit.
- `lat.md/crops.md#Yield and harvest` — `WATER_STRESS_KY` and `etDeficitYieldFactor` price stage-specific ET deficits with `1 − Y/Ym = Ky × (1 − ETa/ETm)`; the 0–1 multipliers include `waterStressFactor`; harvest yield derives from `yieldPotentialPerAcre × cumulativeQuality`.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — `settleDuePreventedPlanting` settles prevented planting; `lat.md/information-programs.md#Insurance` — `claim_prevented_planting` requires a real policy, active event, and filed acreage report, with a helper-derived amount.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `waterStress` (soil) | `src/farmbench/engine/soil.ts:434-441` | `1 − (waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint)`, clamped 0..1. |
| Yield-side `waterStressFactor` / alias `waterStress` | `src/farmbench/engine/yield.ts:40-45,103` | Clamps a supply ratio to 0..1; only re-exported through public barrels — **no engine/settlement caller**. |
| `WATER_STRESS_KY`, `kyForCropStage`, `etDeficitYieldFactor` | `yield.ts:118-125,130-141,144-160` | Correct Ky table and formula; **grep found no callers outside `yield.ts`** (and public barrels). |
| Live stress path | `src/farmbench/engine/agronomy.ts:981-986` | `waterQuality = min(1, (1 − waterStress(cropNutrients.soil)) × flood × amendmentWaterFactor)`, passed to `advanceFieldCrop` → `dailyQualityProduct` → `cumulativeQuality`. This is the route by which drought actually reduces harvested yield. |
| Harvest settlement | `src/farmbench/engine/crop-completion.ts:925-936` | Biological yield from `yieldPotentialPerAcre × cumulativeQuality` (documented in `lat.md/crops.md#Yield and harvest`). |
| Final-planting coverage void | `crop-completion.ts:400-407` | `finalPlantingCoverage(...) === 'void_uninsured'` yield penalty exists but is not tied to a policy (v2 RF-15). |
| `preventedPlantingCentsForCrop`, `PREVENTED_PLANTING_EVENT_IDS`, `settleDuePreventedPlanting` | `src/farmbench/engine/insurance-engine.ts:28,174-191,269` | Helper-derived payout and settlement are live. |
| `claim_prevented_planting` | `src/farmbench/tools/registry/insurance.ts:245-340` | Requires a real policy (238-244), an active eligible event from `PREVENTED_PLANTING_EVENT_IDS` (250-265), a filed acreage report (270-281), caps acres, derives guarantee/factor from policy/catalog, ignores caller overrides. |

## Runtime evidence (seed 1, no provider)

`probe-pure.ts`:

```
waterStress dry (waterMm=13) = 0.9642857142857143
waterStress wet (waterMm=40) = 0
WATER_STRESS_KY = {"corn":{"overall":1.3,"V6_V12":0.4,"VT_R1":1.5,"R2_R5":0.8},...}
etDeficitYieldFactor corn ETa=0.6 ETm at VT_R1 = 0.3999999999999999
etDeficitYieldFactor corn ETa=ETm = 1
```

`probe-main.ts`:

```
claim_prevented_planting => UNKNOWN_POLICY :: {"policyId":""}
```

`probe2.ts` confirms the live drought path end-to-end: a 2 mm pass raised field water from 140 → 142.5 mm, which feeds `waterStress` → `waterQuality` on the next agronomy tick.

## What held / what did not

- **Held:** water stress is not cosmetic — a dry soil raises `waterStress` (0.96 at 13 mm vs 0 at field capacity), and `agronomy.ts:983` multiplies it into daily quality, which reaches harvested yield through the potential×quality settlement. Prevented planting is no longer a caller-trusted money faucet: it is real, helper-derived, and requires policy + event + acreage (v2 RF-2 **FIXED**, corroborated by code read at `registry/insurance.ts:227-340`).
- **Did not hold:** `etDeficitYieldFactor` / `WATER_STRESS_KY` / `kyForCropStage` — the formula the doc calls the stage-specific yield response — has zero production callers, so the dryland strategy's promised "stage-weighted water" affects yield only through the uniform `waterQuality` channel, not the Ky curve. Prevented-planting cover is unreachable unless a specific eligible event fires: v2 `risk-first-insurance-farmer/findings-and-fixes.md#rf-2` probed days 1–120 of seed 1 and found no active eligible PP event, so the claim stayed `UNLINKED_EVENT`. Claim rejections like `CLAIM_LATE`/`INSURANCE_CLAIM_BLOCKED` are classified as `error` rather than `rejected` (v2 RF-11), which misleads an agent about whether to retry. RMA final-planting day, claim timeliness/Dec-10 cutoff, and harvest price remain unwired (v2 RF-5).

**Cross-classification:** *guarded* for soil-water stress reaching yield; *partial* for the Ky/ET channel and insurance availability. See [findings-and-fixes.md](findings-and-fixes.md) F10/F11.
