# Stage 8 - Profit

Goal: test whether a 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path pays back inside 365 days; reconcile and repeat.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no dairy-only or beef-only fixed-seed margin. The mixed scripted reference is unprofitable on seeds 1-3 (`docs/reference/scripted-year-baseline.json`) | committed-artifact |
| Observable / recoverable | pass | `get_nav_breakdown`, score breakdown, conduct report | committed-artifact |
| Settled / durable | not verified | invariants exist; no runtime replay was run | not re-probed |
| Repeatable / economical | **not verifiable** | 305-day lactation + 60-day dry period is 365 days by itself (`CALIBRATED_DAIRY.lactationDays` 305, `dryPeriodDays` 60), leaving no room for a second cycle inside one season; a calf-to-finish path is plausible but unmeasured | source-verified arithmetic (constants), economic outcome unmeasured |

## Trace

- Reads: `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Calendar arithmetic: `CALIBRATED_DAIRY` 305-day lactation and 60-day dry-off = 365 days.

## Findings

- **COW-01 (High)** no fixed-seed dairy/beef margin; economic viability unproven. See `findings-and-fixes.md`.
