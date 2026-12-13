# crp_ready_strip_35 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, controlling the conservation-eligible strip, choosing cover/program use, filing acreage by the FSA deadline, watching practice and setback rules, deciding to enrol, farm or sell. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

`parcels.json`, `land-auctions/auctions.json`; `catalog/parcels.ts`; `state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`; `scenario.ts`; `scoring.ts`; `soil.ts`; `soil-grading.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `lease-engine.ts`; `leases.ts`; `parcel-transfers.ts`; `water-rights.ts`; `programs.ts`; `calibrated-finance.ts`; `finance/transfers-night.ts`; `finance-system.ts`; `observe-alerts.ts`; `realism/zone-nav.ts`; `realism/zone-observation.ts`; tools `registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`, `programs.ts`, `observe.ts`.

## Evidence classes

- **source-verified**; **committed-artifact**; **historical** (prompt IDs L-02/L-04/L-06 and CRP-01); **runtime-probed** none.

## Prior items checked

- **CRP-01** ("CRP effects are read-only response data, not a cash settlement"): **not reproducible** - `crpRentalNight` posts the annual rental. Recorded as prompt-drift (CR-03).
- The prompt's requested check that `crpEnrollmentEffects` has no production caller: it has a tool-response caller (CR-02), no settlement caller.
- `programs.ts#fsaEligibility` is live through `src/farmbench/tools/registry/programs.ts` (~1240) and `src/farmbench/tools/registry/observe.ts` (~1327).
- **L-02 advisory quotes / L-04 zone-history lag / L-06 invariant gap:** re-checked; no new source-verified defect beyond CR-05.

## Unverified claims / uncertainty

- Whether CRP rent beats farming the strip (needs a fixed-seed run).
- Whether the engine quote display on sale lots is intentional.

## Probes not performed

No fixed-seed run, no `invokeTool` probe, no `bun test`.
