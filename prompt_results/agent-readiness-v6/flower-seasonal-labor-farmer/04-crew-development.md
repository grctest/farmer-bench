# Stage 4 — Crew development

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **partially functional**. Training, coaching, warning, promotion, performance
scoring and morale all persist and have real effects — but on a flower cut, none of them
changes speed, quality or cost (SL-07); the only live effect is on qualification (skill floor)
and resignation (morale).

## Evidence matrix

| Tool / symbol | Registration & predicate | Mutation | Effect on the flower cut | Evidence |
|---|---|---|---|---|
| `train_worker` | `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` (order 95, `M/A/E`) | `labour-management.ts#trainWorker`: `skill = min(2, skill + 0.1)`, `training.daysCompleted+1`; posts `TRAINING_COST_CENTS = 12_500` | skill is only used for `skill >= 0.5` floor / `machine_operator` minSkill; **not** cut hours, quality or pay | source-verified |
| `coach_worker` / `warn_worker` | `labor-performance.ts#laborPerformanceToolEntries` (49.51/49.52) | `worker-performance.ts#coachWorker`/`#warnWorker` move `performanceScore` ±0.05/0.1 (bounded, employed worker only) | `performanceScore` consumed by `workerSkillFactor`; not called by the flower cut | source-verified |
| `promote_worker` | `labor.ts#laborToolEntries` (47.1) | `role = 'foreman'`; foremen are **barred** from `foremanCanAssignOrder` harvest operations | reduces cut eligibility | source-verified |
| `get_worker_performance` | `labor-performance.ts` (49.54) | read-only report (`performanceScore`, tier, delegation quality, incident/rework counts) | none | source-verified |
| `performanceScore` | `worker-performance.ts:53` | neutral `0.85`; EWMA 0.2 over verified/done/failed/refused tasks | only via `workerSkillFactor` | source-verified |
| `advanceWorkerPerformanceNight` | `worker-performance.ts:270`, called `labor-system.ts:562` | folds each terminal task once (`lastScoredTaskId`) and pending haul reviews into the seam | none for cut settlement | source-verified |
| `moraleBand` / `resignationRisk` | `crew-morale.ts` | bands at 70/45/20; `resignationRisk = fatigue/100 (+0.25 late pay)`; morale drives `QUIT_MORALE_FLOOR` quit roll at Night (`labor-system.ts:917+`) | live: a quit removes the cutter | source-verified |
| `workerSkillFactor` | `workforce.ts:1342` | `(0.9 + performance×0.1 + skillBonus) × (1 − fatigueDebit)` | applied at `crop-completion-harvest.ts:1464` (non-flower harvest) and milking; **never** in `applyFlowerHarvestCompletion` | source-verified |

## SL-07 — skill, training and performance do not reach the flower cut

`applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:1385`) computes

- value per bunch: `crop.base_price × quality.valueFactor × flowerCutHoursValueFactor(bookedHours)`
  where `bookedHours` is `postFlowerCutLabour.posting.hours` (= `flowerCutHoursForAcres`, fixed
  by acreage, independent of skill);
- grade: `harvestQualityOverlay` over the *stand*, never the operator;
- pay: `hours × hourlyWageCents` via `updateWorkerDay`.

Consequences (source-derived): a 0.95-skill, 20-day-trained, coached cutter and a fresh 0.5
cutter with the same wage and acres produce the same cut hours, same lot quantity, same grade
and same pay. `onboardingHoursFactorForWorker` does not enter `postFlowerCutLabour` either —
it only scales the scheduler's phase crew hours (1/1.25), not the cut's settlement hours.

Morale *is* live: `resignationRisk` and `QUIT_MORALE_FLOOR` at Night can remove a hand, and
`set_worker_schedule` (`timeOffDays`) makes the hand unavailable. Those are availability
effects, not cutting-quality effects.

## Verdict

- Exposed/Reachable/Executed: pass — tools mutate real seams; the EWMA scoring runs at Night.
- Effective: **fail for the persona's edge** — "crew development changes cutting quality or
  speed" is not true for flowers (SL-07). Morale has a live (quit) effect.
- Repeatability: the performance loop works per worker across weeks.
- Runtime: **not re-probed**.
