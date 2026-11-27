# Stage 6 — Stand recovery and yield effect

**Design intent.** `lat.md/crops.md#Yield and harvest` says final population/quality feed yield factors and harvest settlement; the prompt asks whether the crust penalty is real, reconciled and settled.

**Exposed / reachable / functional**

- `crustEmergenceFactor` multiplies `physicalQuality` on every tick (`src/farmbench/engine/agronomy.ts:1000-1003`), and `physicalQuality` is passed into `advanceFieldCrop` (`agronomy.ts:1190-1210`), which accumulates `dailyQuality`/`cumulativeQuality` used by harvest to derive biological yield (`lat.md/crops.md:23`; `src/farmbench/engine/yield.ts`, `src/farmbench/engine/crop-valuation.ts`).
- Stand telemetry (`emergedPlantsPerAcre`, `crustLossPct`, `targetPlantsPerAcre`) persists on the stand (`withStandTelemetry`, `crop-zones.ts:1243-1254`) and survives completion (`crop-completion.ts:1163-1169`) and observation (`observe-views.ts:1271-1276`).
- A successful replant re-enters the same stand pipeline with fresh planting-day/window effects (`crop-completion.ts:580-646`), so recovery is a genuine state reset rather than a notice.

**Broken / missing for an AI agent**

- The yield debit is applied through the generic quality accumulator with no explicit population-yield curve: `yield.ts#populationFactor` exists but the crust path does not write `emergedPlantsPerAcre` into the yield factor directly, so a thin stand's final population is not independently reconciled at harvest.
- Because stand telemetry is only written when `crustLossFraction > 0` (`agronomy.ts:1156-1169`), an agent cannot audit the final population-versus-target outcome from a post-emergence observation unless a crust event actually fired.

**Fix.** Feed `emergedPlantsPerAcre / targetPlantsPerAcre` into `yieldPotential`/`harvestedYield` as an explicit stand-density factor and publish a final stand-recovery line in `get_field_status` at/after harvest.
