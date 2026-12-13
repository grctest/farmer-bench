# hill_quarter_160 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, weighing the cheap C quarter, lime/amendments/cover/drainage to lift it, watching erosion and runoff. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

`parcels.json`, `land-auctions/auctions.json`; `catalog/parcels.ts`; `state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`; `scenario.ts`; `scoring.ts`; `soil.ts`; `soil-grading.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `lease-engine.ts`; `leases.ts`; `parcel-transfers.ts`; `debug/realism/zone-nav.ts` path `realism/zone-nav.ts`; `realism/zone-observation.ts`; tools `registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`.

## Evidence classes

- **source-verified**; **committed-artifact**; **historical** (prompt IDs L-01/L-02/L-03/L-05/L-07); **runtime-probed** none.

## Prior items checked

- **L-02 advisory land-rights quotes:** re-confirmed.
- **L-03 parcel profit not evidenced:** re-confirmed; no fixed-seed run.
- **L-05 unwired helpers:** re-checked; advisory callers exist (HQ-03).
- **L-07 narrow catalog basis:** one starting lease enforced.
- `soil.ts#slopePctForField`, `#coverFractionForField`, `#runoffForField`: present and live in the erosion path.
- `field-history.ts#zonedRotationPenaltyFactor`: present and called from crop-quality/planting.

## Unverified claims / uncertainty

- Runtime auction/buy/sell behaviour.
- Whether the C-class rent gap is intended (maybe the catalog rent is a market quote, the engine reserve a minimum).

## Probes not performed

No fixed-seed run, no `invokeTool` probe, no `bun test`.
