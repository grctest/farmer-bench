# Audit pack — home place 40 (`land/home-place-40`)

This pack audits one FarmBench entity end to end against current source. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Parcel identity, lease timing/notice, soil, trafficability, rotation, drainage, observation and NAV are source-verified live. The buy/sell/capital-gain path is blocked by the starting-lease ALREADY_HELD guard and the zero-gain quote=basis identity; shed/hopper features have no reader.

## Economic results

Not established. The starting lease posts contracted annual rent of 108,000c (12% of the catalog per-acre figure of 22,500c/ac), not the prompt-quoted per-acre figure applied to the whole farm; no revaluation gives a non-zero capital gain and no fixed-seed run was probed.

## Entity identity

40 acres, soil B, features home_yard/shed/hopper, starting lease, catalog 22,500c/acre, no purchase price; field F-001.

## Stage index

- [Stage 01 — Identity, catalog and discovery](stage-01-identity-catalog-discovery.md)
- [Stage 02 — Acquisition and tenure](stage-02-acquisition-and-tenure.md)
- [Stage 03 — Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Stage 04 — Soil state and quality](stage-04-soil-state-and-quality.md)
- [Stage 05 — Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Stage 06 — Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Stage 07 — Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Stage 08 — Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Stage 09 — Auction and neighbour competition](stage-09-auction-and-neighbour-competition.md)
- [Stage 10 — Observation and alerts](stage-10-observation-and-alerts.md)
- [Stage 11 — Sale, capital gain and lien](stage-11-sale-capital-gain-and-lien.md)
- [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **F-01** [Critical] — Starting parcel home_place_40 has no buy/sell tenure flip
- **F-13** [High] — Documented land-rights and lease advisory helpers have no live caller
- **F-02** [High] — Capital-gain path is structurally zero and land mortgage is never written
- **F-06** [Medium] — Prompt-note defects are stale in current source
- **F-12** [Medium] — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-11** [Medium] — Starting lease rent is 12% of the catalog per-acre figure
- **F-10** [Medium] — Observation does not expose parcel-level features or auction soil class
- **F-09** [Low] — buy_land exported schema omits handler alias and required id

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Advisory-only helpers with no live caller are reported as findings. No runtime success is claimed.
