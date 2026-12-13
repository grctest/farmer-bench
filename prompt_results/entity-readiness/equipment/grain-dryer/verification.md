# Verification - Grain dryer

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `crop-operations` (Hauling and storage), `crops`, `finance`, `events-markets`, `machinery-labor`, `scheduler`, `weather`, `land-water` (Farm utilities), `tool-catalog`, `tool-domains`, `tool-plumbing`; plus `AGENTS.md`.
- Recorded context: seed `gd-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Drying engine: `src/farmbench/engine/drying.ts` - `DryerState` 39, provisional capacity 368, cost 387, safe moisture 404, estimate 455, dry lot 787-960, hours 977, gallons 1017, plan 1097, equilibrium 1193, mycotoxin 1331, readout 1730-1845, ceilings 1888-1910, heat 1937-1985, commercial fee 2014.
- Calibration: `src/farmbench/engine/calibrated-livestock.ts` 536-562.
- State: `src/farmbench/engine/state/types.ts` 480, 587-595.
- Tools: `src/farmbench/tools/registry/storage.ts` (`dry_batch` 1143+, refuel 2389), `infrastructure.ts#dryingHeatShare` 118, `machinery-repair.ts` 646-657, `automation` buy/status entries.
- Automation: `src/farmbench/engine/automation-effects.ts` 466-790; `automation-profiles.ts` 125-133; `automation-assets.ts` 737-772.
- Asset/valuation: `src/farmbench/engine/machinery.ts` 2145-2179; `infrastructure-assets.ts` 2638-2682; `scoring.ts` (no dryer bucket); `state/invariants.ts`.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played drying season (no run).
- Whether any non-standard opening or snapshot ships a dryer (the standard scenario has none; source grep found no creator).

## Reproducing the arithmetic

- Fuel per bu-point: `0.02 gal * 3.785411784 L/gal = 0.0757 L`; at 15c/L delivery ~= `1.14c` per bu-point.
- 1,000 bu from 20% to 15%: 5,000 bu-points * 0.0757 L ~= 378.5 L ~= 5,678c fuel at 15c/L.
- Batch cap: `500 bu/h * 10 h = 5,000 bu` per call.
- Heat share (70 C, 20% moisture, 5 h): `heat = 10/40 = 0.25`; `wetness = 5/10 + 0.5 = 1.0`; `0.25 * 1.0 * 5 * 0.05 = 0.0625` (6.25% value haircut).
