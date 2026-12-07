# Stage 12: Profit, invariants and repeatability

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime is **not re-probed**, so this is a
source-derived reconciliation, not a measured margin.

## Technical

- Memory persists and is bounded: every write path `.slice(-4)`
  (`field-history.ts:33,306,335,358,621,1234`) and is invariant-checked
  (`invariants-extra.ts:1964-2009`).
- Continuous-corn penalty reaches harvested yield
  (`crop-completion-harvest.ts:603-608` → `yield.ts:46-68`).
- Legume N credit reaches harvest (`crop-completion-harvest.ts:623`).
- A second season drops the oldest entry by construction of `.slice(-4)`.

## Economic (source-derived, not measured)

- The continuous-corn factor (`continuousCornYieldFactor`, `yield.ts:341`)
  reduces harvested yield for corn after corn, so rotation memory has a real
  economic effect.
- The legume credit raises the nitrogen credit at harvest.
- The diversity bonus has **no** economic effect: `rotationDiversityAdvisory`
  has no caller (F-01).
- The planting-time rotation quality seed has **no** economic effect:
  `withPlantingHistoryQuality` has no caller (F-02).

One seed cannot establish profitability; generic reference profitability is not
used. Report technical and economic results separately.

Stage 12 verdict: **partially functional**.
