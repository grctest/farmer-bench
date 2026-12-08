# Stage 1 — Identity and acquisition

**Verdict: Partially functional.** A right is dated state with a deterministic id and expiry, but expiry semantics spill one year and re-purchase resets usage.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Id | `WR-<fieldId>` (surface) / `WELL-<fieldId>` (well) | `engine/water-rights.ts:98`, `:103` | source-verified |
| Not a catalog source | `water.json` holds only `domestic_well`, `river_surface_right` | `catalog/data/water/water.json` | source-verified |
| Expiry write | `expiresYearIndex = year + max(1, years)` | `engine/water-rights.ts:249` | source-verified |
| Expiry read | expired when `expiresYearIndex < yearIndex` | `engine/water-rights.ts:199-204` | source-verified |
| Status exposure | full `state.water` plus per-right `rightId`/`remainingLitres`, limit, acres, expiry from persisted rights | `tools/registry/water.ts:182-213` | source-verified |
| Annual reset | `usedMl = 0` once per crop year | `engine/water-rights.ts:119-136` | source-verified |

## Trace

`get_water_status` echoes the persisted `WaterState`, so the right's `annualLimitMl`, `acres`, `expiresYearIndex` and `usedMl` (hence remaining) are visible. The reset is keyed on `lastIrrigationYearIndex`, and `acquireWaterRight` writes a fresh right with `usedMl: 0` regardless of year.

## Findings

- **WA-06 (Low -> Medium):** `<` makes a right last `years + 1` years.
- **WA-02 (High):** a same-year re-purchase is an unguarded reset of `usedMl`.
