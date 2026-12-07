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
