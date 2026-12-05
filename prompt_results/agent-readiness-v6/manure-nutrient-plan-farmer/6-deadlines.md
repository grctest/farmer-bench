# Stage 6 — Deadlines

Gate verdict: **Partially functional** (source-verified). Annual late penalty + construction-review penalty are once-only and Night-live **from year 1**; within a first 365-day horizon they cannot fire; recovery hint for construction review names the wrong tool.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| Night sweep | — | `sweepMmpDeadlines(state,clock)` | penalty postings, penalty/checked markers, notices, reputation −2 | `settlementSweepsNight` (`engine/finance/lending-night.ts:139`), called by `createFinanceSystem` (`engine/finance-system.ts:197`) **before** `advanceManureStorageNight:200` | `programsState.applications` markers | `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_*` notices | debit `fines`/credit `cash` | `engine/compliance.ts:559-712 sweepMmpDeadlines` | source-verified | Executed (year≥1) |
| Recovery read | `get_mmp_status` `*`; `manage_manure status` | `manureManagementStatus` / `mmpCadenceView` | none | — | plan + filings | due years, overdue penalty view | — | `engine/manure-management.ts:214`; `engine/manure-storage.ts:1233-1293 mmpCadenceView` | source-verified | Observable~ |
| Recovery write | `file_report` M/A/E; `record_construction_review` M/A/E | `fileManureManagementPlan('annual_update')`; `recordConstructionReview` | fee posting / marker | — | plan/applications | — | annual fee / none | `tools/registry/compliance.ts:61`; `tools/registry/finance-filings.ts:32` | source-verified | Reachable |

## Trace

- Order verified: `createFinanceSystem` calls `settlementSweepsNight` (which calls `sweepMmpDeadlines`) then `advanceManureStorageNight` — prompt-required order holds, both live.
- Annual penalty: `MMP_LATE_PENALTY_PCT=0.10`, cap 45,000c (`engine/compliance.ts:499-502`); fee re-derived from **last filing's filed `animalUnitCapacity`** (MF-C), penalty marker `${MMP_PENALTY_PREFIX}${dueYear}` makes it once-per-year; grace 30 days (`MMP_ANNUAL_UPDATE_GRACE_DAYS`). If filed capacity is 0 (legacy filing without capacity) the loop `continue`s without marking — penalty silently never posts.
- Construction review: only when `mmpConstructionPermitRequired(latestCapacity)` (filed ≥1000 AU). Checked-key per yearIndex; `constructionReviewPassed` accepts **any** year's passed marker forever (`:531-551`). Penalty 25,000c once ever (`CONSTRUCTION_REVIEW_PENALIZED_KEY`), after filing+90d; before that a `..._REQUIRED` notice each new yearIndex.
- **Horizon impossibility (source-derived arithmetic):** `mmpCadenceWindow` due years start at `filedYear+1`. Filing on any day of year 0 → first due/overdue in year 1 → **no annual fee or late penalty inside a 365-day season beginning at year 0**. Prompt stage 6 question answered: yes, annual due date falls outside the horizon unless the run starts mid-plan (opening scenario with pre-filed plan).
- Notice enabling tools: `observe-alerts.ts:3345-3347` maps both construction codes → `file_report`. `file_report` cannot record a construction review; correct tool is `record_construction_review`. `manureAlerts` mmp_overdue correctly maps → `file_report` but uses `mmpCadenceView` penalty (same formula, duplicated in `manure-storage.ts:1253-1266`).
- Recovery after missed filing: annual update remains payable (fee includes all due years × annual fee; late penalty already posted separately — agent pays both), construction penalty is once-ever even if review later recorded (penalized key never cleared). No state corruption found; notices use fixed ids `NOTICE-MMP-LATE-<year>` (unique per year, but a second sweep same year is marker-guarded).

## Gate assessment

Executed ✓ (from year 1), Effective ~ (filed-capacity basis, MF-C), Observable ✗ for construction recovery (wrong enabling tool), Settled ✓ once-only, Repeatable ✓ across years in source.
