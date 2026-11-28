# Stage 3 — Ration and nutrition

Verdict: partial (engine works; planning-doc drift). Evidence: source-verified.

`SPECIES_RATIONS.broiler:63-67` requires starter/grower/finisher, substitutes cattle-grain/soy-meal/layer-ration. `BROILER_PHASES:112-116` and `broilerPhaseForAge:119-127` consume starter ≤21 d, grower ≤42 d, finisher after; the in-code comment (`:104-110`) marks 0–14/14–28/28–63 planning prose stale (B-F3). `evaluateRation:194`, `rationSwitchPenalty:380` with its 7-day cost (`livestock-husbandry.ts:290,372`), and `heatIntakeFactor` (`livestock-tick.ts:236-237`) are live; catalog feed/water 0.11 kg and 0.22 L per head/day.

Water restriction lowers intake by 0.1 (`livestock-ration.ts:842`) but has no hard tool gate (B-F6). A wrong-phase ration scores incomplete and switch shock costs gain rather than being a free reload.
