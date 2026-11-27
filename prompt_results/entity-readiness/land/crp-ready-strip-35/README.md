# Audit pack — CRP-ready strip 35 (`land/crp-ready-strip-35`)
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Overall verdict

**Partially functional**
## Technical support

The program_eligible flag is disclosed by get_field_status/get_land_auctions; fsaEligibility is live from the programs tool and observe.ts:1238, and crpRentalNight posts rental. `crpEnrollmentEffects` is only re-exported, so the documented conservation effect has no production writer (F-06).
## Economic results

Not established. CRP rental is live on the calibrated October sweep with a 25,000 c breach fine, but no fixed-seed enrollment season was probed; year-0 capital gain is zero (F-01).
## Persona / frame

AI agent on a conservation-eligible strip: choose cover/program use, file acreage by FSA deadlines, watch setbacks, decide enroll/farm/sell. Seed not probed.
## Entity identity

35 acres, soil C, 180,000 c/ac, feature `program_eligible`; rent multiplier C=0.82.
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
- **F-06** [High] — CRP enrolment effects are only re-exported; there is no production caller
- **F-01** [High] — Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- **F-02** [High] — Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- **F-03** [Medium] — Land-rights helpers are live only as advisory read quotes, not settlement
- **F-04** [Medium] — Rotation-quality helper chain has no live caller
- **F-10** [Low] — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
