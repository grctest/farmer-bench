# Stage 5 - Cross-season persistence

Verdict: **Fully functional** (source-verified; WR-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Derived durability | Rebuilt from persisted history across years | `fieldMoaResistance` reads all completed orders, separating prior years from the current year | `src/farmbench/engine/agronomy.ts` (620-673); `priorYearSpraysByMode` (530-566) |
| Year boundary | Streak resets, factor persists | Prior-year orders seed the map; the streak restarts in the new year | `agronomy.ts` (633-671, 673-729) |
| Mechanical stamp | Persisted on the field | `weedResistance` stamp with factor, mode, streak, order, machine, year, day | `src/farmbench/engine/crop-operations.ts` (149-164, 1684-1693) |
| Second season | Consequence visible | Scouting publishes resistance and its limit; spray gate and efficacy consume it | `field-work.ts` (980-984); `field-work-resistance.ts` (24-33) |
| Invariant | Bounds survive | The derived value is bounded by `fieldMoaResistance`; the stamp is **not** validated (WR-02) | `agronomy.ts` (620-730); `state/invariants*.ts` (no `weedResistance` check) |

## Trace

Resistance survives the year boundary because its inputs (work orders) do; the per-year streak reset prevents an old streak from compounding forever. The mechanical stamp is durable but only loosely bounded - it is written by the engine and read by `weedResistanceForOrder`, with no invariant.

## Findings

### WR-02 - Persisted resistance stamp is not invariant-validated (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-operations.ts` (149-164, 1684-1693); `src/farmbench/engine/state/invariants-extra.ts`.
- Why: `WeedResistanceStamp.factor` is a persisted 0..1 value that feeds cross-field uplift and the resistance read, but no state invariant checks its band, mode, streak or date. A corrupt save could carry a NaN or out-of-band factor.
- Fix: add an invariant in `assertCropAnimalCareState` (or the chemical-state pass) bounding `factor` to 0..1, `sameModeStreak` to a non-negative safe integer, `mode` to the published union, and `yearIndex`/`day` to valid ranges.
- Positive regression: a stamp at factor 1.0, day 365 passes; 1.2 or NaN throws.
- Negative regression: an absent stamp remains a no-op (no phantom resistance).

## Regression scenarios

- Positive: year 1 heavy same-mode use -> year 2 scouting shows the carried factor with a reset streak.
- Negative: a rotated mode starts from its own zero stamp, not the previous mode's.
