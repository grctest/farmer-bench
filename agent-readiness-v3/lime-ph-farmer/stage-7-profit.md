# Stage 7 — Profit: does a fixed-seed 365-day year reward corrected pH and punish acidic neglect?

## Intended behavior

The benchmark should reward the pH manager's edge and punish acidic neglect through sufficiency and yield, producing a measurable profit difference over a 365-day season (`lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`, `lat.md/agent-readiness.md#Agent readiness audits`, `README.md`). General profitability calibration is a known open item, but the *relative* pH decision should still register.

## What works now

- A full 365-day run is reachable through the public dispatcher with `advanceDriverDay` (which wraps `end_phase` ×3 + reflection-gated `end_day`); both comparison runs completed with the clock past day 365 (`absday 366` and `372`).
- The physics that *would* reward correction is wired: pH → daily quality → cumulative quality → yield (`src/farmbench/engine/agronomy.ts:993-995`, `src/farmbench/engine/yield.ts#harvestedYield`), and liming genuinely changes soil pH (`src/farmbench/engine/crop-operations.ts:354-359`).
- Scoring is dual-basis and deterministic; the probe read `navCents` / `navBasis` from `snapshot(session.run)` (`src/farmbench/engine/facade.ts:312`).

## What is broken / missing now

- **No acidic neglect to punish.** Every opening field starts at pH 6.4–6.6 (`src/farmbench/engine/soil.ts:162-172`, `src/farmbench/engine/scenario.ts:373`), so the "neglect" arm already has optimal pH quality. The strategy has no differential to exploit (LIME-1).
- **Measured seed-1 result: liming loses.** Neglect: NAV 21,178,013¢, cash 4,593,345¢, final pH 6.5, no lime record. Limed: NAV 20,954,191¢, cash 3,922,693¢, final pH 6.545, `lime:{status:'incorporated'}`. Corrected pH produced **less** NAV and cash, not more (LIME-5).
- **Absolute profitability remains uncalibrated.** Both arms lost cash from the 10,000,000¢ opening (README notes the reference year is not reliably profitable and `lat.md/agent-readiness.md#Agent readiness audits#Final remediation pass` lists profitability floors / fixed-cost-yield calibration as still open). This is an external-data/product-decision item, not a local pH fix.
- **Staleness and zone targeting cannot contribute within the horizon.** `LIME_STALE_SEASONS = 3` (LIME-8) and zone-scoped lime crashes (LIME-2), so two of the strategy's three claimed edges (stale-aware re-application, variable-rate targeting) are unavailable in the scored year. What remains is a whole-field pH nudge on already-neutral soil.
- **VRA lime is a free-looking paper trail** (LIME-3), so an agent optimizing observed "applied" prescriptions could game the log without paying — a scoring-integrity concern even though NAV does not currently credit it.

## Exact fixes

- Add a seed-varied acidic opening and make the acceptance criterion an A/B 365-day run: with `soil.ph ≈ 5.4`, one 2 t/ac lime application must lift `phQualityFactor` and produce a higher NAV than the unlimed acidic control on the same seed (LIME-1/LIME-5). This is the single change that makes the persona testable.
- Fix zone-scoped work-order acres (LIME-2) and wire a real per-zone lime recommendation (LIME-3/LIME-4) before claiming variable-rate ROI.
- Keep the horizon at 365 days; do not "fix" staleness by extending the horizon. Either add a day-based staleness rule visible within a year or accept it as a multi-year mechanic and stop advertising stale-aware correction for one-year runs (LIME-8).
- Absolute profitability floors require external economic data / a product decision; record that separately rather than tuning arbitrary constants here.
