# Stage 3 - Weather survival

Goal: `transplantWeatherFactor` and batch health reach stand population and quality; a weather-killed plug cannot become a full-value crop.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | engine path only (no tool); preview published on the batch card |
| Reachable | pass | any batch hand-off |
| Executed | pass | `transplantEstablishmentPreview` computes `healthFactor`, `weatherFactor` and `effectiveFactor` from one formula shared with settlement | source-verified (`src/farmbench/engine/transplants.ts:359-380`) |
| Effective | **partial** | `weatherFactorForNightMin` returns only 0.9 (<=0 C), 0.95 (<=5 C) or 1 (`:342-346`), so cold discounts but can never kill; and `useTransplantBatch` never refuses a batch with `healthPct <= 0` (`:440-475`), so a fully dead batch can be planted into a paid work order | source-verified |
| Observable / recoverable | pass | preview shows the night minimum behind the factor | committed-artifact |
| Settled / durable | pass | health factor banked on the batch and multiplied into stand population at completion | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/transplants.ts#transplantWeatherFactor`, `#transplantEstablishmentPreview`, `#useTransplantBatch`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (health bank).

## Findings

- **F102-02 (Low)** zero-health batches are plantable and cold never kills. See `findings-and-fixes.md`.
