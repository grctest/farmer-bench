# 7. Resistance across seasons

## Scope

Verify `resistanceFactorAfterSpray` is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, while `projectResistanceTrajectory` stays advisory; confirm repeated same-mode sprays persist a penalty.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Constants | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` (2), `#RESISTANCE_UNDERDOSE_INCREMENT` (0.15), `#RESISTANCE_SPRAY_GATE` (0.9) | source-verified | matches prompt |
| Per-spray math | `application-constraints.ts#resistanceFactorAfterSpray` (line 1814) | source-verified | +0.15 underdose; +0.1 per streak step beyond 2; +0.05 tank-mix conflict; clamped 0..1 |
| Field-level recompute | `agronomy.ts#fieldMoaResistanceDetail` (line 645) | source-verified | rebuilt from completed work orders; per-mode streak resets at year boundary; mechanical weed passes relieve resistance |
| Zone-level path | `spatial-nutrients-spray-health.ts#applySprayToZones` (line ~872) ← `crop-zone-commit.ts` | source-verified | applies `resistanceFactorAfterSpray` per MoA per zone |
| Spray gate | `tools/registry/field-work-resistance.ts#sprayResistanceDecision` / `#sprayThresholdBlock` | source-verified | blocks at resistance ≥ 0.9 with `RESISTANCE_LIMIT` |
| Live efficacy penalty | `agronomy.ts#fieldPestQuality` `sprayResistance` arg | source-verified | `efficacy = max(0.5, 1 - min(0.5, resistance)) * sprayEfficacy` |
| Advisory trajectory | `tools/registry/observability.ts` line ~3031 | source-verified | `projectResistanceTrajectory` read-only; not settlement |
| Persistence across seasons | `agronomy.ts#priorYearSpraysByMode` / `#priorYearResistanceAdvisory` | source-verified | prior-year completed sprays are replayed into the resistance map; streak resets but the per-mode stamp carries |

## Trace

- **Exposed:** read through `scout_field.resistance` / `resistanceLimit` and `weedManagementAlerts`.
- **Reachable:** applies to any corn/corn_early/soybean field with completed same-mode sprays.
- **Executed:** recomputed at each read; written back per-field/per-zone on spray completion.
- **Effective:** lowers post-spray quality reset; at 0.5 resistance the reset drops from 1.0 to ~0.925.
- **Observable/Recoverable:** `RESISTANCE_LIMIT` rejection with `scout_field` as enabling tool; rotating modes resets the streak.

## Status

- Evidence class: `source-verified`
- Outcome: **fully wired** (source)
