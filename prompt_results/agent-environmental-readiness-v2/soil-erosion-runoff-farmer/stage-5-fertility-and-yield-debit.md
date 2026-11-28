# Stage 5 — Fertility and yield debit

Lost topsoil and nutrients must reduce pools and settled yield.

**Design intent:** `lat.md/crops.md#Soil` and `#Yield and harvest` describe pool debit and yield memory; `lat.md/enterprise-economics.md#Varieties and soil grading` documents soil quality in returns.

**What works (source-verified):** runoff debits N/P/K pools via `applyNutrientFlux` (`agronomy-field-weather.ts:310-317`); nightly soil loss updates the field (`agronomy.ts:1028-1035`); `soilMemoryYieldFactor` (`yield.ts:365`) and `soilGradingQualityFactor` (`soil-grading.ts:437`, called at `crop-completion.ts:1742`) carry degradation into settled yield; `environmentalQualityBreakdown` prices soil N/P/K into NAV.

**What is broken (source-verified, Low):** the observed `soilLostKgHa` still prefers `field.cropStand?.soilLostKgHa` over `field.erosionLossKgHa` (`observe-views.ts:1831`, `observability.ts:2317`) without separate labels, so an agent cannot distinguish stand-level from field-level soil loss (F-5).

**Verdict:** debit reaches yield and NAV; observation conflates two sources.
