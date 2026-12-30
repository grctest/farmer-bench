# Stage 7 — Resistance across seasons

**Status: Fully functional (source-verified).** Same-mode resistance is a live persisted penalty
via `fieldMoaResistance`; `projectResistanceTrajectory` remains a hypothetical calculator.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `RESISTANCE_SAME_MODE_TRIP = 2`, `UNDERDOSE_INCREMENT = 0.15`, `+0.05` tank-mix | `application-constraints.ts:1800-1810`, `:1814-1836` | source-verified |
| Live at Night through `fieldMoaResistance` | `agronomy.ts:1748, 2267` passes `min(0.5, fieldMoaResistance(...))` into `fieldPestQuality` | source-verified |
| Live spray gate at 0.9 | `field-work-resistance.ts:32` (`sprayResistanceDecision`) → `sprayThresholdBlock` `RESISTANCE_LIMIT` | source-verified |
| Live in zone spatial spray | `spatial-nutrients-spray-health.ts:872` | source-verified |
| Mechanical weed passes relieve resistance | `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` (`agronomy.ts:500, 700-716`) | source-verified |
| Streak resets at crop-year boundary, accumulation carries | `fieldMoaResistanceDetail` (`agronomy.ts:645-750`) rebuilds from all completed orders, resetting streak on year change | source-verified |
| `projectResistanceTrajectory` advisory only | `observability.ts:3031` read | source-verified |
| Invariant bound | `assertFieldChemicalState` (`invariants.ts:763`) | source-verified |

## Trace

- **Tool/action:** `spray_field` (booking), `scout_field` (reads `resistance` and `resistanceLimit`).
- **Handler:** `field-work.ts` spray path (`withRecordedSprayMode`) stores `modeOfAction`;
  `field-work-resistance.ts` blocks when `resistance >= 0.9`.
- **Engine mutation:** `spatial-nutrients-spray-health.ts#applySprayToZones` and the
  `resistanceFactorAfterSpray` replay in `agronomy.ts#fieldMoaResistanceDetail`.
- **Night caller:** `fieldPestQuality` uses the capped resistance inside its recently-sprayed reset.
- **Persisted state:** derived from `state.workOrders` (completed, timestamped); no separate
  resistance field is persisted for inc; the spatial grid persists `zone.resistanceByMoa`.
- **Observation:** `fieldDecisionProjection` (via `fieldMoaResistanceDetail`) and scouting
  `resistance`/`resistanceLimit`.
- **Ledger/NAV:** no direct entry; the penalty shows up as weaker pest-quality reset and a block
  at 0.9.
- **Invariants:** resistance must be finite in `[0,1]`.

## Assessment

Repeated same-mode sprays on soybean persist a real penalty: `resistanceFactorAfterSpray` adds
0.15 per under-dosed pass, 0.10 per pass beyond the trip, 0.05 per tank-mix conflict; the streak
resets at the year boundary but the accumulated factor carries forward. The `sprayResistanceDecision`
gate refuses another same-mode pass at 0.9. This satisfies "a real penalty or honestly report the
gap" — no gap.
