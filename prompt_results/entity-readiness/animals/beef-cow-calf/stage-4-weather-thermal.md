# Stage 4 — Weather and thermal

Verdict: partial. Evidence: source-verified.

Daily temperature/humidity reach `heatIntakeFactor` at `livestock-tick.ts:236-237`, so a hot spell cuts intake and gain; `observe-alerts.ts` raises `herd:heat_window` alerts for heat-sensitive herds using the seeded forecast, and `observe-views.ts:1469-1532` publishes `heatDome`/`heatStressIndex`. Drought empties forage through `forage.ts`; a wet cold snap raises maintenance energy through thermal bands (`thermalBandsForDay` in `livestock-ration.ts`).

Gap (C-F1): although `conceptionProbability` is documented as weather-derived for advanced reproduction (`lat.md/livestock-systems.md#Advanced reproduction:101`), no dedicated THI→conception or early-embryonic-loss factor was found in `livestock-breeding.ts` for the natural service path. Breeding seasonality is not exposed as a specific agent-facing band.
