# Stage 4 — Weather and thermal conditions

Verdict: works. Evidence: source-verified.

Daily temperature/humidity feed `heatIntakeFactor` at `livestock-tick.ts:236-237`; above 32 °C intake falls and gain follows through `advanceHerdForTick`/`advanceHerdDetail`, with mortality from `settleMortality`. Forward alert: `observe-alerts.ts:1773-1798` emits `broiler:heat_window:<herd>` for a forecast ≥32 °C within three days, with the enabling `manage_livestock action:microclimate` and `manage_water_ops` tools. Brooder cold risk is a separate stamped state (`species-husbandry.ts:216-224,568-574`).

Thermal stress carries through to final live weight because `weightAtAgeKg`/gain is intake-driven, not a cosmetic label; sale grades from persisted weight and health (`livestock-processing.ts#meatChickenGrade` / `#processorDeliveryAcceptance`). No dispatcher probe was run, so this is a source-derived conclusion.
