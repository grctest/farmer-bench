# Stage 6 - Deadlines

Persona watches MMP deadlines and recovery. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `sweepMmpDeadlines` | `src/farmbench/engine/compliance.ts:626-779` | called from `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` |
| Night assembly | `src/farmbench/engine/finance-system.ts#createFinanceSystem` (`149-...`, payroll/tax/sweeps order) | manure storage advance also in the finance Night |
| Penalties | `MMP_LATE_PENALTY_PCT` 0.1 (`566`), `MMP_LATE_PENALTY_CAP_CENTS` 45,000 (`569`), `CONSTRUCTION_REVIEW_PENALTY_CENTS` 25,000 (`575`) | |
| Grace | `MMP_ANNUAL_UPDATE_GRACE_DAYS` 30 (`563`) | |
| Recovery | `file_report` MMP types, `record_construction_review`, `get_mmp_status` | |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Live caller | sweep runs in the finance Night | pass | `settlementSweepsNight` (lending-night) | source-verified |
| Night includes storage | `advanceManureStorageNight` called in the finance Night | pass | `finance-system.ts` | source-verified |
| Late penalty | once per overdue year, 10% of fee capped, reputation -2 | pass | `643-707` | source-verified |
| Once-only | marker `mmp_penalized:<year>` | pass | `645-646` | source-verified |
| Paid-year guard | years <= `lastAnnualFeePaidYearIndex` skipped | pass | `642-644` | source-verified |
| Construction review | required at >= 1,000 AU; penalty once after 90 days without a passed review | pass | `708-777` | source-verified |
| Construction review capacity | uses the latest **filed** capacity, not live AU | **fail** (MF-10) | `708-710,647-649` | source-verified |
| Horizon | an annual due date can fall outside a 365-day run | pass - the loop only includes years <= current | `mmpCadenceWindow:129-142` | source-verified |
| Status/alert parity | `get_mmp_status` recovers actionably | partial - cadence readout uses grace 0 (MF-01) | `mmpCadenceStatus` | source-verified |

## Trace

1. `sweepMmpDeadlines` returns unchanged without a filed plan/anniversary.
2. It builds the cadence window with the 30-day grace and, for each overdue year not paid through, prices 10% of the capped annual fee, posts `fines`/`cash`, adds a `MMP_ANNUAL_UPDATE_LATE` notice, docks regulator reputation 2, and marks the year.
3. If the latest filed capacity needs a construction permit, it checks once per year: without any passed review, it warns for the first 90 days after the initial filing and then posts the one-time 25,000c penalty with a notice.
4. Recovery: `file_report` for the annual update pays arrears and sets `lastAnnualFeePaidYearIndex`; `record_construction_review` adds the passed marker so the penalty branch is skipped.

## Notes

- The construction-review trigger reads `plan.filings[last].animalUnitCapacity`, frozen at filing time; a herd that grows past 1,000 AU after filing is never reviewed.
- The 365-day horizon: with an initial filing early in the year, the first anniversary (and therefore the first annual fee/penalty year) can fall inside the run; a late-year initial filing defers it to the next year.
