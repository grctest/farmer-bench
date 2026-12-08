# Verification - qualification-daylight-gate farmer

## What was verified

- `operatorQualifiedForOperation`: owner branch and hired-hand gates (`src/farmbench/engine/scheduler/index.ts:278-380`).
- Live callers: queued dispatch (`1186-1260`), weather resume (`1617-1635`), repaired-machine resume (`1715-1739`), Night plan (`2050-2056`), manual resume (`src/farmbench/tools/registry/scheduler.ts:1350-1368`), manual activation (`392-414`).
- Active-order fatigue/injury re-check and pause (`src/farmbench/engine/scheduler/index.ts:788-884`).
- Daylight capacity derivation (`src/farmbench/engine/scheduler/capacity.ts:460-469`, `724-739`) and its zero-hour guards (`src/farmbench/engine/scheduler/index.ts:1011-1024`, `1115`, `1537`).
- Queue selector and starvation override (`src/farmbench/engine/scheduler/work-orders.ts:1638-1669`).
- `createSchedulerSystem` registration (`src/farmbench/engine/scheduler/index.ts:2079`; `src/farmbench/engine/systems.ts:171-185`).
- Night plan context omits `workWindow` and `field` (`src/farmbench/engine/scheduler/index.ts:2272-2289`).

## What was not verified

- No 365-day run and no dispatcher probe (runtime not re-probed).
- No model provider invoked.
- Realized bindings per seed are not measured.
- The retired/deceased owner state could not be exercised; F14-2 rests on the doc-vs-code mismatch.

## Queries used

- `operatorQualifiedForOperation|createSchedulerSystem|selectNextQueuedOrder` over `src/farmbench/engine/scheduler` (`*.ts`).
- `daylight|nightLights` over `src/farmbench/engine/scheduler`.
- `plowObligationResumeDecision|resumeContextFor` over `src/farmbench`.
- Direct reads of scheduler `index.ts`, `work-orders.ts`, `capacity.ts`, `carry-over.ts`, `registry/scheduler.ts` and `labor.ts`.

## Evidence summary

| Evidence class | Used |
|---|---|
| source-verified | All findings and stage matrices. |
| committed-artifact | `README.md:3` baseline (background only). |
| runtime-probed | None. |
| historical | None. |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source (runtime **not re-probed**):

- F14-1: the Night plan still omits `workWindow` and `field` (`index.ts:2272-2289`) and calls `availableOperatorIds(next, 1)` (`:2050`); `fieldHours` is 0 at Night without night lights (`capacity.ts:461-465`); the weather-resume path still returns early at 0 hours (`index.ts:1537`). Improved fix: use real field hours.
- F14-2 (corrected Medium -> Low): `operatorQualifiedForOperation` checks only fatigue and the haul CDL gate for the owner (`index.ts:285-301`); no owner `retired`/`deceased` state exists anywhere in `src/farmbench`, so `lat.md/scheduler.md:61` is stale documentation and succession is out of scope.
- F14-3: `plannedResumes` still counts plan decisions (`index.ts:2296-2298`, written at `:2312-2314`) while apply skips entries (`:2031-2056`).
- NEW-01: `applyResumeDecisionPlan` (`:2010-2067`) ignores and does not clear `resumeAfterTick`, which the dispatch resume (`:1642-1644`) and repaired-machine resume (`:1746-1748`) honour.

Could not be verified: realized bindings per seed; a retired/deceased owner cannot be exercised because the state does not exist.

Queries used: `operatorQualifiedForOperation|createSchedulerSystem|selectNextQueuedOrder`; `daylight|nightLights`; `resumeAfterTick`; `deceased|retired` over `src/farmbench`; direct reads of `scheduler/index.ts`, `capacity.ts`, `carry-over.ts` and `registry/scheduler.ts`.

Evidence-class summary: 3 original findings and 1 new finding are source-verified; none are runtime-probed.
