# 05 — Frost gates and winterisation

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/land-water.md#Irrigation hazards and frost`: frost planting override, bounded protection, winterisation deadline, burst-pipe charge.

## Observed implementation

- `src/farmbench/engine/water-rights.ts:902-925` — `frostPlantingGate` applies only to `FROST_TENDER_CROPS`, requires an explicit `override` when forecast ≤ hardiness threshold, and exposes `failedStandRisk`/warnings.
- `src/farmbench/engine/water-rights.ts:1007-1019` — `frostProtectionOutcome` returns `{survivalFactor: min(1, 0.5 + lift), costCents: FROST_PROTECTION_COST_CENTS}` where lift is 0.35 at ≤0 °C else 0.2. Benefit is bounded (≤0.85), cost is fixed.
- `src/farmbench/engine/water-rights.ts:677,1466` — `winterisationStatus`; `:709` `burstPipeOutcome`.
- `src/farmbench/engine/water-operations.ts:322-345` — Evening frost arm resolves at Night against actual weather and preserves an existing guard.

## Assessment

Override, bounded outcome, winterisation status and Night resolution are all present. No runtime probe of an Evening arm → Night outcome was executed.
