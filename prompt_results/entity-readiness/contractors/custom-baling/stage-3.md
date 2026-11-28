# Stage 3: Seasonal capacity windows

This document audits the **seasonal capacity windows** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Pool draw | `contractorPoolCrewDays` `contractor-capacity.ts:121-142` bases 0.85–1.15 variation | source-verified |
| Booked share | `contractorBookedShare:150-175` Gaussian around peak week with 3-week spread | source-verified |
| Hint | `nextWeekWithCapacityFor:238-260` verifies the hinted week can absorb requested crew-days | source-verified |
| Exhaustion | `CONTRACTOR_UNAVAILABLE` from `bookContractor:409-414` and handlers `machinery.ts:2369-2383,2528-2542` | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Pool draw | `contractorPoolCrewDays` | source-verified |
| Booked share | `contractorBookedShare:150-175` | source-verified |
| Hint | `nextWeekWithCapacityFor:238-260` | source-verified |
| Exhaustion | `CONTRACTOR_UNAVAILABLE` | source-verified |

## Findings raised by this stage

None.
