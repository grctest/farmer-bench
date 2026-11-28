# Livestock-heat-load farmer — audit index

**Lens:** rising tMax and heat load cutting intake, gains, milk and fertility, with shade/cooling/shelter mitigation. **Verdict: heat mechanics are live and wired into the nightly tick and reproduction; read surfaces are partly regime-blind — 5 current findings (1 high, 3 medium, 1 low); 1 previously reported finding is now resolved.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; the resolved item is documented in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Broken | `get_herd_status` reads regime-blind `dailyWeather` while the tick is regime-aware (H1) |
| 2 Thermal band detection | Works | `thermalBandsForDay`/`heatIntakeFactor` thresholds are real and reached |
| 3 Intake and ration response | Partial | Two separate heat-factor computations with different fallbacks (M4) |
| 4 Shelter mitigation | Partial | Intake recovery is dairy/sheep-only; health relief is general (M3) |
| 5 Fertility | Works | `tMaxC` reaches nightly conception; tool AI breeding now regime-aware (M5 resolved) |
| 6 Hazards | Partial | Heat notices can be truncated by the 3-notice cap (M2) |
| 7 Profit | Works-with-caveat | Mitigation genuinely changes losses, but read surfaces can mislead |

## Design docs consulted

`lat.md/livestock-systems.md#Nutrition and growth` (29) and `#Advanced reproduction` (95), `lat.md/nutrient-herd-detail.md#Body condition and hazards` (47), `lat.md/weather.md#Daily weather` (7), `lat.md/environmental-systems.md#Worker safety` (31), `lat.md/tool-domains.md`, plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-thermal-band-detection.md`, `stage-3-intake-and-ration-response.md`, `stage-4-shelter-mitigation.md`, `stage-5-fertility.md`, `stage-6-hazards.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings, fixes, and the resolved item.
