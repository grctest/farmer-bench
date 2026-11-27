# Audit pack — dad's place 240 (`land/dads-place-240`)
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Overall verdict

**Partially functional**
## Technical support

The 240-acre high-value parcel loads once and its B+ soil feeds soil/NAV paths; lease, auction and sale loops are live. The financed-buy branch is the sharpest defect here because a caller-chosen 1-cent down payment finances most of a 189,600,000 c purchase (F-02).
## Economic results

Not established. Source arithmetic: price 790,000*240 = 189,600,000 c plus 2% closing; at yearIndex 1 the revaluation would quote 291,600,000 c, an unpersisted 102,000,000 c apparent gain (F-01). No run probed.
## Persona / frame

AI agent deciding whether to take the largest, most expensive parcel: cash or loan against collateral, rotation to earn rent, buy/lease/improve/pass. Seed not probed.
## Entity identity

240 acres, soil B+, 790,000 c/ac; rent multiplier B+=1.01.
## Stage index
- [Stage 01 — Identity, catalog and discovery](stage-01-identity-catalog-and-discovery.md)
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
- [findings-and-fixes.md](findings-and-fixes.md)- [verification.md](verification.md)
## Findings summary
- **F-02** [High] — Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- **F-01** [High] — Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- **F-03** [Medium] — Land-rights helpers are live only as advisory read quotes, not settlement
- **F-04** [Medium] — Rotation-quality helper chain has no live caller
- **F-05** [Medium] — Zone roll-up factor is published in a read view but is not itself a settlement input
- **F-10** [Low] — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
