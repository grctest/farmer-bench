# Verification and limits - domestic well

Snapshot: `4c62961e3` (working tree read 2026-12-17).

## Persona record

| Setting | Value |
|---|---|
| Seed | `3` (fixed; the seed of the committed v6 counterfactual artifact) |
| Ruleset | `standard` difficulty, `full` observability (`run-modes/modes.json`); `rulesetId` is recorded but no longer selects behaviour (`scenario.ts`) |
| Opening scenario | `standard`: `home_place_40`, 40 leased acres, features `home_yard`/`shed`/`hopper`, opening cash 10,000,000 cents |
| Horizon | 365 days / 1,460 phase ticks (one crop year), plus a source-level second-season replay analysis |

Runtime behaviour is **not re-probed**: no dispatcher probe, no `bun test`, no check chain, no model provider. Source-derived arithmetic can establish a defect or an impossibility, but it cannot establish that a dispatcher path succeeds at runtime.

## Read

- Design docs (non-test Markdown directly under `lat.md/`), with the water-relevant ones read in full: `land-water.md`, `catalog-domains.md`, `weather.md`, `finance-night.md`; and the water/crops/tools/NAV sections of `scoring.md`, `crops.md`, `information-programs.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`. Root `README.md` and the water entries of `CHANGELOG.md`.
- Source: `catalog/water.ts`, `catalog/schemas.ts` (water schemas), `catalog/data/water/water.json`, `engine/water-rights.ts` (full), `engine/water-operations.ts` (full), `engine/tile-drainage.ts` (drainage seam), `engine/sensor-irrigation.ts` (full), `engine/variable-irrigation.ts` (full), `engine/agronomy.ts`/`agronomy-field-weather.ts`/`agronomy-charges.ts` (water, frost, burst and ET settlement), `engine/observe.ts`/`observe-alerts.ts`/`observe-views.ts` (water observations), `engine/scoring.ts` (water-right NAV), `engine/events.ts` (drought/severity), `engine/soil.ts`, `engine/crop-kill-gates.ts`, `engine/machinery-system.ts` (pivot wear), `engine/labor-system.ts` (Night pass order), `engine/tick.ts`, `engine/state/*` (water, field, invariants), `tools/registry.ts`, `tools/registry/water.ts`, `water-operations.ts`, `field-work.ts`, `field-work-irrigation-gates.ts`, `infrastructure.ts`, `crop-animal-expansion.ts`, `community.ts`, `observability.ts`, `w3-read-tools.ts`, `registry-work-orders.ts`, `registry-work-order-zones.ts`, `tools/input-schema-fallbacks.ts` + `.json`, `catalog/data/equipment.json`, `catalog/data/parcels.json`.

## Not read

The remaining `lat.md/` documents (livestock, marketing, web client and so on) were not read in full; they do not describe the domestic-well water loop. No `plans/` or `deferred/` document was used to establish current status. Prior reports in this folder were read only to preserve historical finding ids; none of their claims is carried forward without re-derivation from source.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | Every current claim, including all 20 findings |
| committed-artifact | Catalog values (`water.json`, `parcels.json`, `equipment.json`, `modes.json`), read as data |
| runtime-probed | none |
| historical | `DW-01`/`DW-02` ids and the earlier report's 3,000 LPM claim, explicitly refuted/updated from current source |

## Confidence

- High: DW-01, DW-03, DW-04, DW-05 (direct code paths with exact arithmetic).
- High: DW-02, DW-06, DW-07, DW-09, DW-14, DW-15, DW-16, DW-17, DW-18, DW-19, DW-20 (direct reads/writes).
- Medium: DW-08, DW-10, DW-11, DW-12, DW-13 (wiring depends on optional state or on the run's catalog/event realization).
- Low: the economic viability verdict - it is source arithmetic over one opening scenario with no run; no seed can establish entity profitability.

## What a probe would settle (not authorized)

- Whether seed `3`'s 365-day run draws a drought event (and which staged severity), a frost, and a cold snap after day 280.
- Whether the first `irrigate_field` on the opening field returns `QUEUED` (this is source-derived but is a runtime status).
- The realized yield delta of one irrigation pass on the opening field.
