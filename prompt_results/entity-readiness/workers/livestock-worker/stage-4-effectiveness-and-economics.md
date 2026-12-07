# Stages 9-12: effectiveness, failure modes, observation, economics

Covers section-3 stages 9 (duties and herd interactions), 10 (failure modes), 11 (observation and
next enabling tool) and 12 (economics, invariants, repeatability) for the `livestock` worker.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `husbandry_task` (`task=feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/vet/dispose`) | animal-care entry | care handler | care ledger, health delta, reserves | Night livestock tick reads ledger | `herd.care.recentTasks`, `lastBeddingDay`, reserves | `get_herd_status` care ages | task cost by published account | `care.ts:58-166`, `:402-473` | source-verified |
| 9 | stale bedding penalty | passive | `beddingStalenessPenaltyPerDay` | health/condition debit | `advanceHerdForTick` Night | `herd.healthPct` | `beddingAgeDays`, `beddingStale` | mortality/write-off | `care.ts:467-473`, `livestock-tick.ts:569-583` | source-verified |
| 10 | no-show/injury/quit | passive | `rollTaskAttendance`, `rollInjury`, resignation | availability and pay changes | Night | seam + worker fields | notices | withheld pay | `task-assignments.ts:531-568`, `labor-system.ts:212-276`, `:859-888` | source-verified |
| 11 | `get_worker_status` / `buildObservation` | observe entry | observation projection | none | reads state | n/a | specialty, duty status, standing duties, night exposure, bedding age | n/a | `observe-views.ts:2939-3110`, `:3164` | source-verified |
| 12 | `scoreFarmRun`, invariants | runner / Night | `scoreFarmRun`, `assertStateInvariants` | NAV/scoring | Night and year boundary | ledger, herds, labour | score report | assets and liabilities | `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified (code path); runtime not probed |

## Trace notes

- **Duties reach herd state.** Feed/water/bedding/clean update the care ledger and health delta;
  bedding/clean stamp `lastBeddingDay` (`care.ts:561-562`). Health-sensitive duties require the
  stockperson specialty (`workforce.ts:113-123`). A stale bedding ledger (>7 days) produces a
  `0.25/day` health debit inside the Night herd tick (`care.ts:467-473`,
  `livestock-tick.ts:569-583`), and dairy mastitis pressure rises with bedding staleness
  (`dairy-operations.ts:1040-1044`). So bedding creates a measurable welfare consequence, not a
  notice.
- **Failure modes are specific and non-destructive.** Attendance no-show/late reduce pay, morale
  and reliability; injuries remove availability with a recovery clock; quits set `employed=false`
  but leave accrued wages payable (`labor-system.ts:856-888`). A failed review withholds but does
  not destroy pay. See LW-02/LW-03 for the two places where the consequence is not recoverable as
  advertised.
- **Observation is disclosive.** The worker view reports `specialty`, `dutyStatus`, standing duties
  with enabling tool, `nightWorkExposure`, `beddingAgeDays` and per-herd care ages
  (`observe-views.ts:3072-3097`, `:3164`). Standing-duty overdue alerts carry an enabling tool
  (`workforce.ts:809-832`).
- **Economics.** Wages accrue from duty/order hours at the worker's band, settle at Night, and post
  once through `pay_payroll`; comp premium and claims are separate ledger lines. This is
  source-verified as an accounting path. A 365-day season was **not** run, so net livestock-worker
  profitability is **not established**; do not infer it from the scripted reference or one seed.
  Invariants and year-boundary persistence are implemented (`state/invariants.ts`,
  `scoring.ts`) but were not exercised.

## Stage verdicts

- Stage 9: **Partially functional** (herd effects and bedding welfare are real; a herd-less
  standing duty pays hours without any herd care - LW-03).
- Stage 10: **Partially functional** (failure modes are specific; blocked-duty and night-work
  recovery defects LW-01/LW-02).
- Stage 11: **Fully functional** (source-verified disclosure of specialty, duty status, bedding
  age, night exposure and next enabling tool).
- Stage 12: **Not verifiable** for economics; durability paths are source-present.
