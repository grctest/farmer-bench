# Stage 9: Settlement and ledger/NAV

This document audits the **settlement and ledger/nav** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Posting | `postLedgerEntry` `machinery.ts:2987-2999`; Night `coop-system.ts:1158-1170`; forfeiture `coop-system.ts:511-525` | source-verified |
| No double charge | Night skips already-noticed bookings `coop-system.ts:902-903`; completion path does not repost the hire cost | source-verified |
| NAV | `scoreFarmRun` counts contractor bookings `scoring.ts:1195`; expense/structures reflected once | source-verified |
| Invariants | `engine/state/invariants-extra.ts:729` validates contractor bookings | source-verified |
| Persistence | Bookings, ledger and reputation survive ticks; `dueYearIndex` makes them year-aware (`machinery.ts:501-507`) | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Posting | `postLedgerEntry` | source-verified |
| No double charge | `coop-system.ts:902-903` | source-verified |
| NAV | `scoreFarmRun` | source-verified |
| Invariants | `engine/state/invariants-extra.ts:729` | source-verified |
| Persistence | `dueYearIndex` | source-verified |

## Findings raised by this stage

None.
