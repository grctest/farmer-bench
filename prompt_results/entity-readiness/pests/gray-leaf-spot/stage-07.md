# Stage 7 — Resistance across seasons

## Scope

Verify `resistanceFactorAfterSpray` (trip 2, underdose +0.15, tank-mix conflict +0.05) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, that `projectResistanceTrajectory` stays advisory, and that repeated same-mode passes persist a real penalty.

## Trace

| Element | Source | Detail |
|---|---|---|
| Constants | `application-constraints.ts:1800-1835` | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `+0.05` for a tank-mix conflict, `0.1 × (streak − trip + 1)` over the trip |
| Gate constant | `application-constraints.ts:1812` | `RESISTANCE_SPRAY_GATE = 0.9` |
| Live builder | `agronomy.ts:645-760` `fieldMoaResistanceDetail` replays completed spray orders per mode, carries prior-year resistance, resets the same-mode streak at a year boundary, and lets completed mechanical weed passes relieve 0.1 | live |
| Live consumer | `agronomy.ts:1748, 2267` passes `min(0.5, fieldMoaResistance(...))` as `sprayResistance` to `fieldPestQuality`; `:1099-1113` scales spray efficacy by `1 − resistance` and applies it to the quality reset | live penalty within 21 days of a spray |
| Gate | `field-work-resistance.ts:31-33, 257-267` → `RESISTANCE_LIMIT` in `sprayThresholdBlock` above 0.9 | live |
| Zone resistance | `spatial-nutrients-spray-health.ts:872-893` calls `resistanceFactorAfterSpray` and writes `zone.resistanceByMoa` | **written but never read** (GLS-11) |
| Advisory projection | `projectResistanceTrajectory` (`pests.ts:1308`) → `get_spray_stop_status` only; tests | advisory-only, confirmed |

For gray leaf spot on corn the only catalog fungicide is `fungicide-generic` (mode `fungicide`, `sprayer-hygiene.ts:15`). Consecutive completed fungicide passes therefore share a mode: pass 2 adds 0.1, pass 3 adds 0.2, etc., capped at 1. `DUPLICATE_SPRAY` blocks the same product within 7 days, so the penalty is reached over spaced applications. `fieldMoaResistanceDetail` reads prior-year completed orders, so resistance carries into a second corn season; the same-mode streak resets at the year boundary.

## Evidence matrix

| Gate | Verdict |
|---|---|
| `resistanceFactorAfterSpray` live in agronomy | pass |
| Live penalty on settlement | pass (spray efficacy haircut within 21 days, gate above 0.9) |
| Persists across a year boundary | pass (prior-year orders replayed; streak reset) |
| `projectResistanceTrajectory` advisory-only | pass |
| Per-zone resistance used | **fail** — written, never read (GLS-11) |
| Caller cannot forge a resistance-free pass | pass — recomputed from persisted work orders |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — same-mode resistance is a real, persisted, settlement-relevant penalty; the zoned per-zone resistance record is dead code.
