# Verification: multi-year continuity

## Fixed setup

Seed 1, single shipped ruleset, 2-3 consecutive 365-day attempts on the same run,
opening scenario "standard".

**Runtime: not re-probed.** No `bun test`/`vitest`, no check chain, no dispatcher
probe, no live model provider, no `lat check` was run (re-run rules). Evidence
class: `source-verified`.

## Verified in source

| Claim | Evidence |
| --- | --- |
| Absolute day is zero-based, validated, monotonic | `src/farmbench/core/calendar.ts:94-102` |
| Clock rolls 365 -> year+1 exactly once | `src/farmbench/engine/clock.ts:100-131` |
| Tick -> clock inverse is consistent | `src/farmbench/engine/clock.ts:82-97` |
| Pause/overdue ages cross years via `absoluteRunDay` | `scheduler/carry-over.ts:376-395, 543-558`; callers `scheduler/index.ts:2284, 2398` |
| Carry-over caps 5/21/21/7 | `scheduler/carry-over.ts:93, 96, 114, 123` |
| Resume order and cancel path | `scheduler/carry-over.ts:665-774, 784-830` |
| Stored quality ages on `yearIndex*365+day` | `engine/crop-quality.ts:1218-1241` |
| Perennial age from `yearIndex`, bounded history | `engine/perennial-blocks.ts:649-689, 1470-1519` |
| Certification ordinals span years | `engine/certifications.ts:63-75, 80-156` |
| Lease notice recurrence for long terms | `engine/lease-shared.ts:25-30`; `engine/lease-engine.ts:1583-1690` |
| Base upkeep accrual year-keyed and capped | `engine/finance-upkeep.ts:28-59, 62-140` |
| Nightly snapshots cover the year boundary | `persistence/run-store.ts:1176-1200` |
| Archive root order-independent | `persistence/archive.ts`; `lat.md/provenance-integrity.md:41` |
| Retention only replaces harness errors | `validity/retention.ts:23-52, 74-111` |
| Observation deadlines use `dueYearIndex` | `engine/observe-alerts.ts:473-543` |
| Stewardship is a pure opening/terminal read | `runner/stewardship.ts:44-77` |

## Not verified

- No live 2-3 year run: no end-to-end assertion that every seam persists rather
  than resets at day 365.
- Magnitudes of upkeep time-weighted loss across a boundary (source-only).
- Archive chain validity after a multi-year run.
- Certification and lease settlement amounts at a real renewal.
- Whether the repeated yearly weather is intentional design or an oversight; the
  code and docs do not say explicitly.

## Queries used

- `grep` over `lat.md` for `multi-year|carry-over|perennial|certification|lease
  renewal|upkeep debt|stewardship|year boundary|absoluteRunDay|weatherYear`.
- `grep` over `src/farmbench` for the prompt symbols: `runScriptedFarmYears`,
  `absoluteRunDay`, `clockAtTick`, `weatherYear`, `climateRegimeForYear`,
  `MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`,
  `OVERDUE_AUTO_CANCEL_DAYS`, `autoResumeDecision`, `advanceStoredCropQuality`,
  `perennialBlockFactor`, `recordBlockYield`, `certificationDaysRemaining`,
  `missedNoticeRecurrenceDay`, `upkeepTimeWeightedDebtPoints`,
  `applyUpkeepDeferredAccrual`, `buildStewardshipReport`, `openRunStore`,
  `buildRunArchive`, `scoreFarmRun`, `indexRetainedEvidence`, `buildObservation`.
- Targeted reads of the files in the table plus `scheduler/index.ts`,
  `scheduler/work-orders.ts`, `runner/scripted.ts`, `engine/weather.ts`,
  `engine/programs.ts`, `engine/observe-alerts.ts`.

## Evidence summary

The year coordinate itself is sound: one absolute-day authority, one rollover, and
carry-over/quality/certification/lease/observation consumers that use it. The gaps
are seams that forgot the year: weather RNG addressing (MYF-01), the upkeep
time-weighted clock (MYF-02), and a cluster of advisory/single-year assumptions
(MYF-03..MYF-11).
