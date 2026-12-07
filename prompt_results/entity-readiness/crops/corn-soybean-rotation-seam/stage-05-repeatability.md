# Stage 5 – Repeatability

**Stage question:** Does corn→soy→corn repeat twice, with missing or out-of-order history failing non-destructively and invariants holding at every hand-off?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass – idempotent writers | source-verified |
| Effective | Pass – bounded history, no dup rows | source-verified |
| Observable & recoverable | Pass – rejection is non-destructive | source-verified |
| Settled & durable | Pass – invariants module present | source-verified |
| Repeatable & economical | **Technical pass; economic unproven** | SV / not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Bounded 4-row history | `field-history.ts:23-40` | SV | repeat-safe |
| Once-per-year guard | `field-history.ts:43,82,444` | SV | no dup |
| Missing history is neutral | `yearsSinceHistoryCrop` returns null (`field-history.ts:100-118`) | SV | intervalPenalty 0 |
| Out-of-order / consecutive handled | `rotationAcceptance` consecutive scan (`field-history.ts:160-200`) | SV | penalty, not crash |
| Strict rejection non-destructive | `registry-work-order-planting.ts:1420-1442` | SV | returns state |
| Invariants | `state/invariants.ts:117` (`assertStateInvariants`) | SV | live |
| Ledger posts once | `ledger.ts:147` (`postLedgerEntry`) | SV | live |

## Trace

Year 1 corn harvest → history [corn] → year 2 soybean plant/harvest → history [corn, soybean] + 40 lb N → year 3 corn plant: `consecutiveCornSeasons` sees soybean break, factor 1.0; `refinedRotationQualityFactor` grants +2% legume credit → history [corn, soybean, corn] → repeat year 4 soybean within the 4-row window.

## Source-verified specifics

- A missing history (`yearsSince === null`) yields no interval penalty and a neutral 1.0, so a first soybean year cannot crash.
- History is capped at four rows, so a long sequence drops the oldest record but never corrupts the streak count (which only scans the tail).

## Gaps

- Two full corn→soy→corn cycles were **not** executed; durability across the year boundary and the economic outcome are unproven. No probe.
