# Postharvest line (`wash_pack / hydro_cooler / forced_air_cooler / grader_sizer`) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the four lines are catalog-backed, priced, NAV-bearing, bounded, batch-processing, dated, dated-spoiling, observed and sold through caller-proof outlets. Two gaps remain: the packhouse premium is booked into inventory value without a matching ledger entry, and non-flower raw quality does not reach the stamped grade. |
| Economic viability | **Not verifiable** — no fixed-seed 365-day dispatcher probe was authorized; all economics are source-derived arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: shipped default farm with no postharvest line installed, horizon 365 days / 1460 ticks; second-season continuity assessed from source only. **No dispatcher, `bun test`, full check chain or live provider was run.** Runtime behavior is **not re-probed**.
- **source-verified**: current `src/farmbench/**` reads with exact symbols below. **committed-artifact**: `lat.md/*.md`, `README.md`, `CHANGELOG.md`. **runtime-probed**: none. **historical**: prior audit folders not used to establish status.

## Entity and bounds

`POSTHARVEST_LINES` (`src/farmbench/engine/postharvest.ts:36`) loads `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` (and `flower_grading`). `MAX_POSTHARVEST_LINES = 8` (line 129) bounds owned lines; `MAX_PROCESSING_LINES = 6` (`engine/value-added-processing.ts:277`) is the separate value-added cap. `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (postharvest.ts:136) is the `processedKg` day-key age window, **not** shelf life; dated shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (line 154), and `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (line 146) keeps the map inside the invariant.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| PH-01 | High | Value premium capitalized into lot value with no balancing ledger entry |
| PH-02 | Medium | Non-flower raw quality does not feed the stamped grade (fixed profile `A`) |
| PH-03 | Medium | No duplicate-batch rejection on a second pass over a still-live raw lot |
| PH-04 | Low | Prompt's "grade-dependent ¢/kg" authority is stale: price is per value-added line |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 | [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md) | PASS |
| 2 | [stage-02-build-and-capital.md](stage-02-build-and-capital.md) | PASS |
| 3 | [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md) | PASS with PH-01 |
| 4 | [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md) | PASS |
| 5 | [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md) | PASS with PH-04 |
| 6 | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | PARTIAL (PH-02) |
| 7 | [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md) | PASS |
| 8 | [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md) | PARTIAL (PH-03) |
| 9 | [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
