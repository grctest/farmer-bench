# Findings and fixes — layer-photoperiod egg-output farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| L-01 | Medium | Status multiplier omits the clock/age factor used at settlement | OPEN | 1,3 |
| L-02 | Medium | Light programme has zero cost and no electricity posting | OPEN | 2,5 |
| L-03 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| L-04 | Low | Egg lot posting authority is not `advanceLayerProgramNight` (citation seam) | OPEN | 4 |

## L-01 — Medium — Readout/settlement disagreement (OPEN)

- **Evidence [source-verified]:** `tools/registry/poultry.ts:249` calls `layerLayMultiplier(batch)` without clock; `poultry.ts:454-472` defaults `layerAgeFactor` to 1 when clock/placement missing; settlement uses `layerProductionFactor(herd, clock)` (`livestock-tick-helpers.ts:353`).
- **Fix:** pass `state.clock` in the status row and publish `molting`/age factor.

## L-02 — Medium — Free lighting (OPEN)

- **Evidence [source-verified]:** `setLayerLightProgram` returns `costCents: 0` with no ledger entry (`poultry.ts:389-393`).
- **Fix:** post a bounded utilities cost keyed to hours above baseline.

## L-03 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** no matching id among 134 lens ids (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** maintained vs short-day (and molt) seed-1 lens with NAV assertion including lighting cost.

## L-04 — Low — Posting authority citation (OPEN)

- **Evidence [source-verified]:** `advanceLayerProgramNight` only advances phases (`poultry.ts:506-590`); egg accrual/collection is in `livestock-tick-helpers.ts:549-557`, `species-husbandry.ts:233-277`, `automation-effects.ts:132-202`.
- **Fix:** cross-link the real authorities in tool description and lat docs.

## Now resolved (verified in current source)

- **"Lay multiplier displayed but not applied to the nightly egg lot":** resolved — multiplier is applied in `productUnitsPerHead` (`livestock-tick-helpers.ts:549-557`).
- **"Molt does not suppress output":** resolved — 0.15 weight in `layerProductionFactor` (`poultry.ts:497`).
- **"No light tool / unbounded hours":** resolved — `manage_poultry action=light` with 8–18 h invariants and persisted `photoperiodHours`.
- **"Layer programme never advances":** resolved — called nightly from `labor-system.ts:695`.

## Recommended fix order

1. L-01 (consistent readout), 2. L-02 (cost), 3. L-03 (counterfactual), 4. L-04 (docs).
