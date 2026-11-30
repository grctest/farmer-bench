# Stage 4 — Mitigation

**Verdict: Aeration/drying genuinely clears the wet condition; the event flare is still only proposed.**

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` lists storage effects and their observations as live; the lens asks that aeration clear the heating flag.

## What works

- [source-verified] `aerateGrainLot` (`drying.ts:1228+`) lowers moisture, reprices grade via `grainGradeAfterDrying`, posts a fan electricity cost and calls `clearWetClockIfDry` on the lot (`drying.ts:1327`), so `wetHoldingHours`/`wetHoldingLimitHours` are cleared once moisture is safe (`drying.ts:107-128`).
- [source-verified] Because `siloHeatingRisk` is a pure function of moisture/temperature/hours, clearing the wet clock also clears the heating flag on the next readout and the next Night pass.
- [source-verified] `manage_storage` is the enabling tool attached to a heating readout (`observe-views-slices.ts:191-195`).

## What is broken or missing for the agent

- [source-verified] `silo_heating` exists only as `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:660-697`); a repository-wide search finds no `silo_heating` row in `catalog/data/events/events.json` and no roll rule in `events.ts`. The event gate therefore cannot fire even when the risk predicate is true (S-02).
- [source-verified] The proposal itself notes an unresolved determinism choice ("26 decides", `:692-693`), so it is a design artifact rather than a scheduled hazard.

## How to fix

- Add the catalog row and a lot-conditional roll rule that calls `siloHeatingRiskLots(state.inventory, grainTemperatureC)` on a named `events` coordinate; reuse the shared thresholds so the event and the Night notice cannot disagree (S-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Aeration/drying can clear persisted conditions; no change this pass.
