# Stage 5 - Reporting

Goal: relative rank is disclosed beside the farm and kept out of the official board and fairness evidence.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `relativeNavEvidence`/`relativeNavRanking`; season board tagging |
| Reachable | pass | needs competitor rows and a farm row | committed-artifact |
| Executed | pass | `relativeNavEvidence` throws if the farm row is absent and lists the ids beating it | committed-artifact |
| Effective | pass | board rows are tagged `official` or `neighbour`; `joinBoardViews` refuses a mixed view with `MIXED_BOARD_SOURCES` | committed-artifact |
| Observable / recoverable | pass | relative rank shown as unofficial context | committed-artifact |
| Settled / durable | pass | no score field consumes it (`ranked: false`) | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/validity/competitors.ts#relativeNavEvidence`; `src/farmbench/season/reports.ts#tagBoardRows`, `#joinBoardViews`.

## Findings

- **NPC-03 (High, economic)** beating scripted neighbours is not a committed measured outcome; profitability unproven.
