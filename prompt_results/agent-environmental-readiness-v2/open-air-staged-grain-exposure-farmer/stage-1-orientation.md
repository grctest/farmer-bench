# Stage 1 — Orientation

**Verdict: Missing — staged-lot cover and hours are not modelled or published.**

## Design intent

`lat.md/crops.md#Yield and harvest` covers the harvest-to-bin hand-off and shrink; `lat.md/machinery-labor.md#Machinery, labor, and stores` covers grain carts and storage; `lat.md/finance.md#Night settlement` covers nightly shrink posting.

## What works

- [source-verified] The storage slice publishes per-lot `moisturePct`, `grade`, `wetHoldingHours`, `siloHeatingRisk` and `nextDaySpoilagePct` (`observe-views-slices.ts:157-196`) for stored lots with assay data.
- [source-verified] `grainStorageRiskReadout` reports `status` including `'wet_holding'`/`'wet_limit_exceeded'` (`drying.ts:920-982`).

## What is broken or missing for the agent

- [source-verified] `stagedOutdoor` is *derived* in the Night pass as `!stored || structure === undefined || capacityUnit mismatch` (`market-system.ts:400-404`); there is no `stagedHours`, `covered` or `exposureHours` field on `InventoryLotState` (`state/storage-state.ts`), and a repository search finds no staging tool in `tools/registry/` (G-02).
- [source-verified] Consequently the harvest/storage read cannot expose staged-lot cover or hours before the Night pass, and the agent has no action to cover a staged pile (G-02).

## How to fix

- Add optional `stagedOutdoorSinceDay`, `stagedCover: 'covered'|'uncovered'|'vermin'` to `InventoryLotState`; stamp them at harvest completion and publish them with `enablingTool: 'cover_staged_lot'`; add that tool (G-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Harvest readout shows staged cover/moisture/hours only if a cover state exists; it does not (High). Open lens-level caveats: High No staged-lot cover state or covering tool (see findings-and-fixes.md).
