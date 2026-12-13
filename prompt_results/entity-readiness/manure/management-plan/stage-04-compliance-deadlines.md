# Stage 4 - Compliance and deadlines

The AU threshold, fee band and late-penalty share must be live, and a missed deadline must produce a specific, dated, non-destructive penalty with an actionable next tool.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Threshold 500 | Pass | source-verified | `src/farmbench/engine/manure-management.ts:17`, `#mmpApplicable:152-154` |
| Fee min/cap | Pass | source-verified | `:23-25`, `#manureManagementAnnualFeeCents:340-353` |
| Late penalty share | Pass | source-verified | `src/farmbench/engine/compliance.ts#MMP_LATE_PENALTY_PCT = 0.1` (`:566`), cap 45,000 (`:569`), applied at `:650-660` |
| Anniversary grace | Pass | source-verified | `#MMP_ANNUAL_UPDATE_GRACE_DAYS = 30` (`:563`), used at `:638` |
| Penalty is dated and once per due year | Pass | source-verified | Marker `MMP_PENALTY_PREFIX + dueYear` (`:645-646`, `:705-706`); notice carries day/year (`:686-697`) |
| Next enabling tool is disclosed | Pass | source-verified | The alert layer maps `MMP_ANNUAL_UPDATE_LATE`/construction codes to `file_report` (`src/farmbench/engine/observe-alerts.ts:3907-3909`); `mmpCadenceView` alert names `file_report` (`src/farmbench/engine/manure-storage.ts:1224-1243`) |
| Penalty is priced from current capacity | **No** | source-verified | It uses `plan.filings[last].animalUnitCapacity` (`compliance.ts:647-656`), the capacity at filing time, not current effective AU |
| Non-destructive | Pass | source-verified | It posts a fine and a reputation hit but keeps the plan and the filing path (`:661-704`) |
| Construction-review duty | Pass | source-verified | 1,000 AU threshold, 90-day window, one-time 25,000c penalty, `file_report` clears it (`:708-777`) |
| Boundary semantics | **Inconsistent** | source-verified | Exactly 500 AU is exempt (`manure-management.ts:152-154`) while the published text says "at or above" (`src/farmbench/tools/registry/manure.ts:753-755`) |

## Full trace

- **Public tool/action:** `file_report` report types `mmp`, `mmp_initial`, `mmp_annual_update`, `construction_review` (`src/farmbench/tools/registry/compliance.ts:482-520`).
- **Handler:** `fileManureManagementPlan` (`compliance.ts:65-277`).
- **Mutation:** plan filings, cash, ledger (`compliance.ts:209-260`); penalty markers and fines (`src/farmbench/engine/compliance.ts:661-707`).
- **Night caller:** `sweepMmpDeadlines` from `src/farmbench/engine/finance/lending-night.ts:129`.
- **Observation:** `get_mmp_status`; `mmpCadenceView` alert (`manure-storage.ts:1224-1243`).
- **Ledger effect:** filing fee `professional_fees`/`cash`; penalty `fines`/`cash` (`compliance.ts:662-678`).
- **Source symbols:** `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_LATE_PENALTY_PCT`, `mmpCadenceWindow`, `sweepMmpDeadlines`.
- **Evidence class:** source-verified.

## Analysis

The deadline machinery is live and readable: a persisted anniversary, a 30-day grace, a once-per-year penalty marker and an alert that names `file_report`. Two accuracy gaps: the penalty is based on the capacity recorded at the last filing, so a farm that expands its herd after filing pays a smaller penalty than its current AU implies; and the exact-500 boundary is classified exempt while the prose says at-or-above.

## Stage findings

- **MMP-02 (Medium):** late penalty uses stale filed capacity.
- **MMP-03 (Low):** exact-threshold classification disagreement.
