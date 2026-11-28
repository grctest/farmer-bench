# Stage 7: Cancellation, penalties and failure modes

This document audits the **cancellation, penalties and failure modes** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Penalty | `CONTRACTOR_CANCELLATION_PCT=0.25` `contractor-capacity.ts:102`; `cancellationPenaltyCents:440-451` | source-verified |
| Cancellation | `cancel_contractor_booking` `machinery.ts:3098-3149` → `settleBookingForfeiture` `coop-system.ts:501-559` posts 25% and −3 once | source-verified |
| Expired / missed | `coop-system.ts:910-962` forfeits with specific notices after 7 days or past `endDay` | source-verified |
| Guard codes | `UNKNOWN_FIELD`, `CAPACITY_EXCEEDED`, `CONTRACTOR_UNAVAILABLE`, `WINDOW_OVERLAP`, `INSUFFICIENT_FUNDS`, `ENABLING_TOOL_REQUIRED` in `machinery.ts` | source-verified |
| Unused field | `ContractorBooking.cancellationPenaltyCents` (PENALTY) | source-verified |

## Gate assessment

Gate failure(s): TR-PENALTY — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Penalty | `CONTRACTOR_CANCELLATION_PCT=0.25` | source-verified |
| Cancellation | `cancel_contractor_booking` | source-verified |
| Expired / missed | `coop-system.ts:910-962` | source-verified |
| Guard codes | `UNKNOWN_FIELD` | source-verified |
| Unused field | `ContractorBooking.cancellationPenaltyCents` | source-verified |

## Findings raised by this stage

TR-PENALTY
