# Stage 3 — No-spray / no-fert tending

**Verdict: fully functional.** Withholding inputs is a real, priced choice: pest pressure and nutrient stress flow through the shared agronomy into quality and yield.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `scout_field` and hand-weeding paths; spray and fertilizer tools exist but are optional | source-verified |
| Reachable | pass | no requirement to spray or fertilize | source-verified |
| Executed | pass | `createSprayWorkOrder`/`createFertilizerWorkOrder` only run when the agent books them; `createAgronomySystem` ticks regardless | source-verified |
| Effective | pass | `fieldPestQuality` falls with untreated pest pressure; `dailyQualityProduct` applies nutrient/water/thermal/pest quality; `floweringHeatGroup` routes flower heat; infection and stress lower flower grade (`flowerHarvestGrade`) | source-verified |
| Observable | pass | pest pressure, stress chips, advisories and thresholds remain readable and name tools | source-verified |
| Settled/durable | pass | stand health, infection pressure and yield factors persist | source-verified |

## Trace

- Engine: `fieldPestPressure`/`fieldPestQuality` (`agronomy.ts`), `dailyQualityProduct` (`phenology.ts`), `floweringHeatGroup` (`crop-zones.ts:1717`), `createAgronomySystem` (`agronomy.ts`), `FLOWERING_HEAT_RULES` (`timing-curves.ts`).
- Tools: `scout_field`, hand-weed operations, optional `spray_field`.
- Persisted state: `pestLevel`, `infectionPressure`, `weedSeedbank`, stand health, `floweringHotDays`.
- Observation: pest/triage advisories.
- Ledger/NAV: saved input spend versus yield/grade loss.

## Notes

The min/max trade-off is instrumented: skipping spray/fert saves cash but raises pest and nutrient stress, which lowers quality and ultimately grade. This is not cosmetic. AUD-02's flower heat branch exists in current source (MI-4), so the prompt's "no flower heat branch" note is stale.
