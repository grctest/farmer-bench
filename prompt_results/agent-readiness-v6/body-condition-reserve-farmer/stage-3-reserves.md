# Stage 3: Reserves — body-condition and reserve farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`manage_livestock action=reserves`, feed/water top-ups, quality reports, freeze effects and nominal stored-feed valuation.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `manage_livestock` reserve actions are registrations | source-verified |
| Reachable | Herd and cash prerequisites | source-verified |
| Executed | Reserve mutations post cash/ledger | source-verified |
| Effective | `reserveCoverageDays`, `reserveQualityReport`, `waterFreezeFraction`, `NOMINAL_FEED_VALUE_CENTS_PER_KG` | source-verified |
| Observable | Reserve days and quality in status/alerts | source-verified |
| Settled | `postLedgerEntry` for purchased feed/water | source-verified |
| Repeatable | Repeat top-ups bounded by reserves | source-verified |

## Positive path

A timed top-up raises reserve cover days and quality before a freeze.

## Negative / guard path

Insufficient cash or invalid quantities refused with unchanged state.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#manageLivestock; src/farmbench/tools/livestock/livestock.ts#livestockToolEntries
- src/farmbench/engine/livestock-reserves.ts#reserveCoverageDaysForHerd#reserveQualityReport#NOMINAL_FEED_VALUE_CENTS_PER_KG#waterFreezeFraction

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
