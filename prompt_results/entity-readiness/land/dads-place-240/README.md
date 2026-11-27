# Audit pack — dad's place 240 (`land/dads-place-240`)

This pack audits one FarmBench entity end to end against current source. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Purchase/sale/lease/soil/drainage/NAV plumbing is live, but the 189,600,000c price cannot be financed: buy_land requires full cash and mortgageBalanceCents has no writer. No auction lot exists.

## Economic results

Not established. Collateral financing advertised in the persona is not implemented; no seed was probed and capital gain is zero on a same-season resale.

## Entity identity

240 acres, soil B+, 790,000c/acre, purchasable/leasable.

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

- **F-04** [High] — Auction competition absent for four of six parcels
- **F-13** [High] — Documented land-rights and lease advisory helpers have no live caller
- **F-02** [High] — Capital-gain path is structurally zero and land mortgage is never written
- **F-06** [Medium] — Prompt-note defects are stale in current source
- **F-12** [Medium] — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-10** [Medium] — Observation does not expose parcel-level features or auction soil class

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Advisory-only helpers with no live caller are reported as findings. No runtime success is claimed.
