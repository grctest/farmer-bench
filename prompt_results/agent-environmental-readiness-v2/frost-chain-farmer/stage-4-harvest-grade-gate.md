# Stage 4 — Harvest-grade gate

## What the agent needs

Frost before harvest must downgrade grade and price through a real gate at settlement.

## What works

- `frostHarvestGate` (`weather.ts:1217-...`) accepts `protectedBufferC` and adds it to forecast (`effectiveForecast = forecast + max(0, protectedBufferC)`, `:1235`), returning `qualityRisk` 0.4 severe / 0.15 mild with an override. [source-verified]
- Harvest override risk is priced into lot value (`crop-completion.ts:2116-2168`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/information-programs.md`. [source-verified]

## What is broken or missing

- **C-03 (High):** the harvest work-order call sites `tools/registry-work-order-harvest.ts:442` and `tools/registry-work-orders.ts:449` call `frostHarvestGate` without `protectedBufferC`, while planting and kill apply `frostBufferC(field)`. A protected field is still graded as exposed at harvest. [source-verified]
- **C-06 (Medium):** `frostQualityRisk` multiplies value (`crop-completion.ts:2116-2120,2167`) but grade derives from moisture/test weight (`:2230-2244`), and `frostDamagePct` is absent from the harvest report — no visible grade band or attribution. [source-verified]

## How to fix

Pass `frostBufferC(field)` at both harvest call sites; add a frost grade band and report the factor.

## Renewal (current source)

Stage is partly functional: both harvest call sites now pass `protectedBufferC: frostBufferC(field)` (`registry-work-order-harvest.ts:461`, `registry-work-orders.ts:483`), resolving C-03, and override risk is priced (`crop-completion.ts:2116-2168`). Residual F3: frost is a value haircut with no grade band or `frostDamagePct` report.
