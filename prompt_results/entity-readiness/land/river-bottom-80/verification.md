# river_bottom_80 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, acquiring river bottom 80 for its A ground, weighing flood risk and tile drainage. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/catalog/data/parcels.json`, `land-auctions/auctions.json`; `catalog/parcels.ts`
- `src/farmbench/engine/state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`; `scenario.ts`; `scoring.ts`; `soil.ts`; `soil-grading.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `lease-engine.ts`; `leases.ts`; `parcel-transfers.ts`; `water-rights.ts`; `water-operations.ts`; `observe-alerts.ts`; `realism/zone-nav.ts`; `realism/zone-observation.ts`
- `src/farmbench/tools/registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`

## Evidence classes

- **source-verified**; **committed-artifact**; **historical** (prompt IDs L-01/L-02/L-03/L-04/L-05/L-06/L-07); **runtime-probed** none.

## Prior items checked

- **L-01 private constants:** re-confirmed (RB-05).
- **L-02 advisory land-rights quotes:** re-confirmed; the helpers are advisory in tool output, not settlement.
- **L-03 parcel profit not evidenced:** re-confirmed; no fixed-seed run.
- **L-04 zone-history lag:** source still keeps zone history separately from field history; not runtime-checked.
- **L-05 unwired helpers:** re-checked; the listed helpers have advisory callers (RB-04).
- **L-06 invariant gap:** `assertStateInvariants` covers land/leases; no new gap found in this read, but not exhaustively proven.
- **L-07 narrow catalog basis:** one starting lease (40 ac) is enforced.
- `water-rights.ts#fieldSetbackDistancesFromFeatures` / `#withFieldSetbacks` and `#MAX_FIELD_SETBACK_M`: present.

## Unverified claims / uncertainty

- Whether `flood_risk` is intended to change hydrology (RB-03).
- Runtime auction/buyout/sale behaviour.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`.
