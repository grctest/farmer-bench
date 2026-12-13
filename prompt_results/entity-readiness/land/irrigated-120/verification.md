# irrigated_120 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, securing `irrigated_120`, scheduling irrigation by stage weight, winterising before day 280, watching for a burst pipe. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

`parcels.json`, `land-auctions/auctions.json`; `catalog/parcels.ts`; `state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`; `scenario.ts`; `scoring.ts`; `soil.ts`; `soil-grading.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `lease-engine.ts`; `leases.ts`; `parcel-transfers.ts`; `water-rights.ts`; `water-operations.ts`; `calibrated-weather.ts`; `observe-alerts.ts`; `machinery-system.ts`; `realism/zone-nav.ts`; `realism/zone-observation.ts`; tools `registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`, `field-work-irrigation-gates.ts`, `water.ts`.

## Evidence classes

- **source-verified**; **committed-artifact**; **historical** (prompt IDs L-01/L-02/L-04/L-06/L-07); **runtime-probed** none.

## Prior items checked

- **L-01 private constants:** re-confirmed (IR-05).
- **L-02 advisory quotes:** re-confirmed (IR-04).
- **L-04 zone-history lag:** not runtime-checked.
- **L-06 invariant gap:** `assertStateInvariants` reviewed; no new gap proven.
- **L-07 narrow catalog basis:** one starting lease enforced.
- `water-rights.ts#parcelSupportsIrrigation` is live: re-confirmed.
- Prompt note `calibrated-weather.ts#majorFloodTrafficabilityDays`: present.

## Unverified claims / uncertainty

- Whether IR-01 actually blocks a real irrigation completion end to end (requires a runtime probe).
- Intended authority between catalog rent and engine reserve.

## Probes not performed

No fixed-seed run, no `invokeTool` probe, no `bun test`.
