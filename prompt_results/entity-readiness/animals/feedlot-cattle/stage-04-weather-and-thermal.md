# Stage 4 — Weather and thermal

Verdict: partial. Evidence: source-verified.

THI/temperature and humidity reach `heatIntakeFactor` at `livestock-tick.ts:236-237`, cutting intake and gain during hot spells; `observe-alerts.ts:1800-1822` emits a five-day feedlot heat-window alert (≥35 °C) with the enabling `manage_livestock action:shelter` tool, and `:1188-1212` gives a second lead-time alert. `observe-views.ts` publishes `heatDome`/`heatStressIndex`; drought raises feed cost through forage/input markets.

Gap (FF-F3): no dedicated mud/cold-pen gain factor; only generic wet-cold bedding penalties exist. Thermal stress does carry through to final carcass weight because gain is intake-driven and grade uses persisted weight (`beefCarcassGrade:215-228`).
