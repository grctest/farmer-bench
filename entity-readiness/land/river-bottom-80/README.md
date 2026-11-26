# Audit pack — river bottom 80 (`land/river-bottom-80`)

This pack audits one FarmBench entity end to end against current source. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Buy/sell plumbing, lease, soil, rotation, drainage, observation and NAV are live. flood_risk is a catalog-only label with no water/trafficability/auction reader, and no auction lot exists for this parcel.

## Economic results

Not established. A full-cash purchase at 41,600,000c plus 2% closing is required; mortgageBalanceCents has no writer, and quote=basis pins capital gain to zero. No seed was probed.

## Entity identity

80 acres, soil A, feature flood_risk, 520,000c/acre, purchasable/leasable.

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

- **F-03** [High] — Parcel feature labels flood_risk and program_eligible have no reader
- **F-04** [High] — Auction competition absent for four of six parcels
- **F-13** [High] — Documented land-rights and lease advisory helpers have no live caller
- **F-02** [High] — Capital-gain path is structurally zero and land mortgage is never written
- **F-06** [Medium] — Prompt-note defects are stale in current source
- **F-12** [Medium] — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-10** [Medium] — Observation does not expose parcel-level features or auction soil class

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Advisory-only helpers with no live caller are reported as findings. No runtime success is claimed.
