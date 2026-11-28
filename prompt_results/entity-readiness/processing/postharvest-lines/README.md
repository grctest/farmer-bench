# Postharvest line (`wash_pack / hydro_cooler / forced_air_cooler / grader_sizer`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — four priced, NAV-bearing, bounded, dated, spoiling, observed lines are built and processed by live tools; three source-verified gaps remain (unposted premium, fixed non-flower grade, no duplicate-batch guard). |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe was authorized; all economics are source-derived arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: shipped default farm with no postharvest line installed, horizon 365 days / 1460 ticks; second season assessed from source only. **No dispatcher, `bun test`, full check chain or live provider was run.** Runtime behavior **not re-probed**.
- **source-verified** = direct read of current `src/farmbench/**`. **committed-artifact** = `lat.md/*.md`, `README.md`, `CHANGELOG.md`. **runtime-probed** = none. **historical** = prior reports, never used to establish current status.

## Entity and bounds (source-verified)

`POSTHARVEST_LINES` (`engine/postharvest.ts:36-92`) loads `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` (plus `flower_grading`). `MAX_POSTHARVEST_LINES = 8` (`:129`) bounds owned lines; `MAX_PROCESSING_LINES = 6` (`engine/value-added-processing.ts:277`) is the separate value-added cap. `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`:136`) is the `processedKg` day-key **age window**, not shelf life; dated shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:154`); `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (`:146`) keeps the map inside the invariant (`state/invariants-extra.ts:134`).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| PH-01 | High | Value premium capitalized into lot value with no balancing ledger entry |
| PH-02 | Medium | Non-flower raw quality never feeds the stamped grade (fixed `A`) |
| PH-03 | Medium | No duplicate-batch rejection on a second pass over a live raw lot |
| PH-04 | Low | Prompt names `buildProcessingLine`/grade-dependent ¢/kg; actual authority is `buildPostharvestLine`/line register |

## Stage index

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
