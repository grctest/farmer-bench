# Stage 5 — Drydown

**Verdict: Drydown is real; the prompt-cited symbol is the wrong mechanism.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects drydown rate to change how fast grain moisture falls toward equilibrium after rain.

## What works

- [source-verified] `estimateFieldHarvestMoisturePct` and `estimateFieldHarvestMoistureWithHumidityPct` (`harvest-moisture.ts:30-54,136-174`) multiply `drydownRatePctPerDay` by temperature/VPD factors; `estimateHarvestMoisture` (`crop-completion.ts:491-565`) uses a catalog base rate plus a calibrated rate and an optional override.

## What is broken or missing for the agent

- [source-verified] `aerationEquilibriumMoisturePct` (`drying.ts:642-657`) takes only air temperature and RH — it never reads `drydownRatePctPerDay`; its caller is aeration equilibrium (M1). The prompt cites this symbol as the drydown authority, which is a citation error.
- [source-verified] `crop-completion-harvest.ts:466-481` passes only the explicit `field.microclimate?.drydownRatePctPerDay` as the override; `fieldWeatherProfileForField` resolves a default of 0 (`weather.ts:810`), so a field without the seam gets no field drydown (M2).

## How to fix

- Cite `harvest-moisture.ts` in the prompt/doc set; if `drying.ts` is meant to be the single authority, add a `drydownRatePctPerDay` parameter and have `harvest-moisture.ts` delegate to it. Pass the resolved profile rate in harvest settlement with explicit override precedence.

## Renewal (current source)

Stage is functionally complete: `crop-completion-harvest.ts:478-487` now uses `resolvedProfile.drydownRatePctPerDay` when no explicit seam exists, resolving M2, and `harvest-moisture.ts` is the real drydown driver. The only residual is the prompt's citation of `drying.ts#aerationEquilibriumMoisturePct` (F4).
