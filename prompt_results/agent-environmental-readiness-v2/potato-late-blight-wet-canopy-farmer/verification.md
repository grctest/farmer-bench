# Verification — potato late-blight wet-canopy farmer

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime status: **not re-probed**. No dispatcher probe was
authorized. Evidence classes: source-verified (file:line) and
committed-artifact.

## What was verified

- `potatoBlightPressure` is a live Night caller, not dead code:
  `src/farmbench/engine/agronomy.ts:1485-1497`, write at `:1511-1514`.
- It derives from seeded weather and rotation memory:
  `src/farmbench/engine/crop-quality.ts:73-96`.
- `potatoBlightQuality` is consumed (not a dead helper):
  `src/farmbench/engine/agronomy.ts:1675-1677`.
- Harvest reads persisted pressure and applies the timing adjustment:
  `src/farmbench/engine/crop-completion-harvest.ts:921-1003`.
- `potatoBlightTimingAdjustment` exists and grades by pressure/window:
  `src/farmbench/engine/crop-quality.ts:1996-2030`.
- Pressure is observable: `src/farmbench/engine/observe-views.ts:2106`,
  `src/farmbench/tools/registry/observability.ts:832`, alert at
  `src/farmbench/engine/observe-alerts.ts:1288`.
- Pressure is a bounded unit interval:
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:152-153`.

## What was not verified

- That a sprayed vs unsprayed fixed-seed season actually differs in profit
  (no runtime).
- Resistant-variety behavior (no input found in the traced path).
- Economic magnitude of the grade discount on a real potato sale.

## Queries run (grep, scoped to src/farmbench)

- `potatoBlightQuality|potatoBlightTimingAdjustment|potatoBlightPressure|blightPressure`
- `wetHoldingHours\s*[:=]` (for the silo audit, reused here only for context)
- `blight|late_blight|resistan` in `src/farmbench/engine/varieties.ts`
  (no blight/resistance matches in varieties)

## Evidence summary

The technical chain Orientation → Pressure → Intervention → Quality is source
verified end to end, with the Intervention feedback gap as the one High finding.
The Profit stage is structurally present but economically unverified.

## Enhancement pass

Re-verified by reading current source (no runtime probe; seed 42, current
ruleset, "standard diversified farm", 365 days):

- `potatoBlightPressure` still at `crop-quality.ts:63-102`, still called from
  `agronomy.ts:1485-1497` and still the sole pressure writer at `:1511-1514`
  via `fieldCropQuality` (`crop-quality.ts:1131-1135`).
- `potatoBlightQuality` consumed at `agronomy.ts:1675-1677`;
  `potatoBlightTimingAdjustment` at `crop-quality.ts:1996-2030`; harvest branch
  at `crop-completion-harvest.ts:921-1003`; protectant window at
  `crop-completion.ts:1316-1354`.
- Readouts: `observe-views.ts:2106`, `observability.ts:832`/`:1074`,
  `observe-alerts.ts:1288`, scout noise at `field-work.ts:874-883`; invariant at
  `invariants-sensing-marketing-water.ts:152-153`.
- Variety resistance: `catalog/varieties.ts:182` maps
  `disease_resistance_pct` to `diseaseResistance`, consumed by
  `crop-completion.ts:1063` (`pestWeight`) - it exists but does not reach
  `potatoBlightPressure`. Original wording "no resistant-variety behaviour"
  should be read that way.
- Counterfactual: `COUNTERFACTUAL_LENSES` exists at
  `runner/lifecycle-drivers-environmental.ts:1611`, but no potato/blight lens is
  registered there, so the profit claim still has no paired protection lens.

New in this pass: stale `cropQuality.blightPressure` after the stand is removed
(NEW-01, Medium) and the protectant branch scoring below no-spray below 0.3
pressure (NEW-02, Low).

Queries used: `potatoBlightPressure|potatoBlightQuality|potatoBlightTimingAdjustment|potatoCureOutcome`,
`cropQuality\s*[:=]`, `potatoBlightProtectantWindow`, `blightPressure`,
`diseaseResistance`, `potato|blight` within `lifecycle-drivers-environmental.ts`
(all scoped to `src/farmbench`).

Evidence-class summary: all enhancement dispositions are source-verified; the
economics of protection remain not re-probed.
