# Stage 12: Profit, invariants and repeatability

This document audits the **profit, invariants and repeatability** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Economics | Reference base 12000¢/acre (catalog base; dead in handler), ceiling 30000¢/acre (dead in handler), week 38, pool 12 crew-days; one seed does not establish profitability | source-verified |
| Repeatability | Bookings are due-year aware (`machinery.ts:500-507`); pools reseed from seed+year (`contractor-capacity.ts:121-175`); reputation persists | source-verified |
| Guard paths | `CONTRACTOR_UNAVAILABLE`, `CROP_NOT_MATURE`, `WINDOW_OVERLAP`, forfeiture paths are source-verified specific and non-destructive | source-verified |
| Runtime | No fixed-seed 365-day run or second-season probe was executed; terminal-state reachability and economics are not runtime-probed | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Economics | `Reference base 12000¢/acre (catalog base; dead in handler), ceiling 30000¢/acre (dead in handler), week 38, pool 12 crew-days; one seed does not establish profitability` | source-verified |
| Repeatability | `machinery.ts:500-507` | source-verified |
| Guard paths | `CONTRACTOR_UNAVAILABLE` | source-verified |
| Runtime | `No fixed-seed 365-day run or second-season probe was executed; terminal-state reachability and economics are not runtime-probed` | source-verified |

## Findings raised by this stage

None.
