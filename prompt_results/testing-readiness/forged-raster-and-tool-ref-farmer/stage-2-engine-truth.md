# Stage 2 — Engine truth wins

Requirement: zone commits and prices must read the persisted grid, not the observed summary.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `applyZoneCompletion` (`src/farmbench/engine/scheduler/zone-commit.ts:66-96`); elevator settlement (`src/farmbench/tools/registry/logistics.ts:1376-1975`) | source-verified |
| Reachable | Work-order completion and sale tools | source-verified |
| Executed | Zone commit reads the order and field state (`zone-commit.ts:72-95`); sale price resolves from the settled lot value or graded market quote (`logistics.ts:1706-1719`) | source-verified |
| Effective | Zone idempotency is from `committedZones` (`zone-commit.ts:75-77`); caller price marks are ignored (`logistics.ts:1706-1719`) | source-verified |
| Observable | Zone complete event (`zone-commit.ts:85-89`); settlement ticket lines (`logistics.ts:1844-1867`) | source-verified |
| Settled/durable | Committed zone bit persists on the order (`zone-commit.ts:90-95`) | source-verified |
| Repeatable/economical | Re-commit is a strict no-op (`zone-commit.ts:75-77`) | source-verified |

## Trace

Zone completion takes only `order`, `zoneId` and the clock. It validates the zone is complete against the order, checks the committed bit, and applies the effect from field state (`zone-commit.ts:66-96`). It never accepts a raster or summary argument. Elevator pricing derives from the lot's settled value (`settledLotPriceCents`) and the graded market quote; the comment at `logistics.ts:1706-1708` states caller marks are ignored. A forged observation therefore has no settlement input.

No finding: this stage is fully functional.
