# Stage 4 — Harvest-grade gate

The persona protects grade before harvest. This link is genuinely live: the harvest tool enforces a forecast-aware gate and the settlement path applies a bounded quality haircut to the graded lot. Its main defects are a missing buffer credit and a write-only risk flag.

## What works

- `frostHarvestGate` (`src/farmbench/engine/weather.ts:670-716`) is a real helper: tender crops with effective forecast ≤ 2 °C return `gated:true, requiresOverride:true` and `qualityRisk` 0.15 (frost) or 0.4 (freeze), or `gated:true` with an override warning when the agent supplies `override:true`. Non-tender crops are ungated. [[lat.md/weather#Field weather]]
- The harvest tool calls it (`src/farmbench/tools/registry-work-order-harvest.ts:210-232`), falling back to `dailyWeather(context.seed, state.clock.day).tMinC` (`:219-225`) and returning `code:'FROST_RISK'` with `qualityRisk` and warnings when an override is required (`:233-246`). Creating the work order is genuinely blocked without the override.
- When the gate is passed with an override, the tool writes `effectData.frostOverride = true` and `effectData.frostQualityRisk = frostGate.qualityRisk` (`registry-work-order-harvest.ts:247-251`) and echoes the data in the result (`:259-277`).
- Settlement applies the risk: `crop-completion.ts:1011-1024` clamps `frostQualityRisk` to [0, 0.5], computes `frostFactor = 1 - frostQualityRisk`, and multiplies it into `settledValueFactor` alongside grade, dockage, contract and worker-skill factors. The lot's cash value therefore really drops. [[lat.md/crops#Yield and harvest]]
- `GRADE_DISCOUNTS` and sale paths pay settled lot value (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`), so the haircut reaches cash rather than being a bookkeeping note.

## What is broken or missing for an AI agent

- **The harvest gate ignores the structural buffer.** `frostHarvestGate` accepts `protectedBufferC` (`weather.ts:674,688`), but the tool's call (`registry-work-order-harvest.ts:226-232`) never passes it. A greenhouse (+4 °C, `protected-cultivation.ts:83-89`) protects the plant from stand kill but does **not** soften the harvest grade gate or its `qualityRisk`. The two frost defenses are inconsistent.
- **The gate's forecast is realized weather by default.** As at planting, a caller that omits `forecastMinC` gets today's actual `tMinC` (`registry-work-order-harvest.ts:219-225`), not a pre-harvest outlook; the agent must read `get_weather_forecast` itself.
- **`frostRiskFlag` is unreadable.** The tool sets it on the field on the gated path (`registry-work-order-harvest.ts:259-263`), but its only other uses are the field declaration and a type check (see Stage 1), so neither the agent nor any later simulation system uses the flag.
- **The override is unconditional, not risk-based.** With `override:true`, the same 0.15/0.4 haircut applies regardless of whether protection was armed or a buffer exists; the agent has no way to reduce a known risk through prior frost chaining.

## How to fix

- Pass `protectedBufferC: frostBufferC(field)` into `frostHarvestGate` at `registry-work-order-harvest.ts:226`, and also credit an armed-night guard where applicable, so the grade risk reflects real protection.
- Source `forecastMinC` from a forecast tool call (or from the persisted frost forecast set at planting), not from realized `dailyWeather`.
- Make `frostRiskFlag` observable (add it to `FieldObservation`/`get_field_status`) or remove it; do not leave a state write with no reader.
- Add a settled-value regression: two identical harvest work orders, one with `override:true` on a freeze forecast, must produce materially different lot cash value — this already works for the base gate, so extend the test to the buffer/armed variants.

## Evidence

Source-verified: `weather.ts:670-716`; `registry-work-order-harvest.ts:210-278`; `crop-completion.ts:1011-1024`; `protected-cultivation.ts:83-89`; `field-state.ts:152`; `invariants-foundation.ts:118-119`; `market-sale-paths.ts#qualityAdjustedPriceCents`. [[lat.md/crops#Yield and harvest]] [[lat.md/weather#Field weather]] Runtime probe unavailable (environment EIO), see folder README.
