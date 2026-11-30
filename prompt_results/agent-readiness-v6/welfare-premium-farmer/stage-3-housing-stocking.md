# Stage 3 — Housing and stocking — welfare-premium farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Gates / evidence class |
|---|---|---|---|
| `get_herd_guide`, `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock` | `tools/registry/housing.ts#housingToolEntries` | `engine/housing.ts#checkHousingCapacity`, `engine/housing-grazing.ts#stockingDensityAuHa/#overstockingConditionPenalty/#overstockingMortalityUplift/#grazingDaysAvailable` | capacity, failed-barn headroom, fence/water gates, 21-day rest, residual limits, stocking pressure, `herdWelfare` housing inputs — source-verified |

## Complete trace

Stocking and grazing helpers have live tick callers, but the header comment at `housing-grazing.ts:2-7` still claims they are dead (WP-05).

## Findings touching this stage

- **WP-05 (Low) — stale header comment contradicts the live call graph.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — WP-05 remains open in current source. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
