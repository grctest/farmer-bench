# 04 — SCC

## Scope

Trace `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`,
result consumption, mastitis treatment, discount/premium/rejection thresholds, and
caller-skill trust.

## Stage verdict

**Partially functional (source-verified).** Scheduling, the skill-gated diagnostic,
SCC/mastitis mutation, treatment withdrawal and the premium/reject ladder all exist
and are live. The stage fails the **identical-threshold** criterion: collect dumps
milk at SCC > 400 (`sccLimit: 400`) while settlement penalises 350–500k and rejects
only at ≥ 750k (MC-05, High). The tool descriptions still advertise a stale
200k/400k ladder.

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `schedule_health_programme` | `herdHealthToolEntries` (`registry/herd-health.ts`), order 94.1, phase `M/A/E`, `available: livestock>0`, prerequisite `livestock` | handler → `scheduleHealthProgramme` (`herd-health-programme.ts`) | `herd.healthProgramme.tasks` | source-verified |
| Exposed | `run_herd_diagnostic` | `herdHealthToolEntries`, order 94.2, phase `M/A/E`, same gate | handler → `runHealthDiagnostic` | task result, `herd.scc`, `herd.mastitis`, `herd.treatments` | source-verified |
| Exposed | `manage_dairy action=treat_mastitis` | `animalCareToolEntries`, phase `M/A/E` | clears `mastitis`, clamps `scc` to `80`, records withdrawal | `herd.treatments` | source-verified |
| Reachable | `HEALTH_TASKS.scc` | cost `800c`, `minSkill 0.6`, interval 30 days, `diagnostic: true` | `runHealthDiagnostic` | `lastDone*`, `result` | source-verified |
| Executed | skill trust | handler computes `routineOperatorSkill(state, operatorId)` (owner = 1); caller `operatorSkill` echoed in `ignoredArgs` | `routineOperatorSkill` | — | source-verified |
| Effective | SCC result consumed | `runHealthDiagnostic kind=scc` writes `measuredScc = 80 + result*420`; mastitis when `>250`, then `mastitisSccUplift(herd.scc,1)` | `mastitisSccUplift` | `herd.scc`, `herd.mastitis`, treatment `mastitis-antibiotic` (16 ticks) | source-verified |
| Effective | thresholds | premium `<=100k` (+40 c/cwt), penalty `350–500k` (−75), reject `>=750k`; `milkGrade` elevated `>200` | `sccPriceAdjustmentCentsPerCwt`, `milkSettlementMultiplier` | — | source-verified |
| Observable | due tasks / coverage | `dueHealthTasks`, `herdHealthAlerts`, `get_herd_health_status` | `taskIsDue`, `healthProgrammeCoverage` | derived | source-verified |

## Trace detail

- **Schedule:** `scheduleHealthProgramme` builds a `HealthTaskRecord` with id
  `HP-${herdId}-${kind}`, `dueDay = clock.day`, status `scheduled`, capped at
  `MAX_HEALTH_TASKS_PER_HERD` (12).
- **Diagnose:** `runHealthDiagnostic` checks `operatorSkill >= t.minSkill`
  (`operatorSkill` is the engine-resolved `routineOperatorSkill`, not a caller
  field); `vaccinate`/`preg_check` also require `vet_assistant` certification.
  It draws `uniform(seed, 'health.treatment', day, phase, 0)` and records the
  result. A task not yet due returns `TASK_NOT_DUE` with `nextDueDay`,
  `nextDueYearIndex`, `nextDueDate`.
- **SCC mutation:** for `kind=scc` and species `dairy_cow`,
  `measuredScc = round(80 + result*420)`; `mastitis = measuredScc > 250`;
  the persisted SCC becomes `mastitisSccUplift(herd.scc ?? measuredScc, 1)` when
  mastitis, else `measuredScc`; `mastitis` is set to `(herd.mastitis ?? 0) + 1` or
  reset to `0`; on mastitis a `mastitis-antibiotic` treatment is added with
  `withdrawalTicks = round(96/24*4) = 16`.
- **Treatment:** `manage_dairy action=treat_mastitis` (or the generic `treat`
  action) clears active cases, clamps SCC to `MASTITIS_TREATMENT_BASELINE_SCC` (80)
  and posts a 16-tick milk withdrawal; cost is `VET_VISIT_FEE_CENTS`.
- **Caller-skill trust:** `run_herd_diagnostic` accepts `operatorSkill` in its
  schema but returns it as `ignoredArgs`; the effective skill comes from the named
  `operatorId` worker via `routineOperatorSkill`, and the owner path resolves to 1.
- **Thresholds:** the calibrated settlement table
  (`sccPriceAdjustmentCentsPerCwt`) is the authority for pricing; the collect gate
  uses a separate `sccLimit` (see MC-05).

## Gaps

- **MC-05 (High):** collect passes `sccLimit: 400` to `milkAndBlock`
  (`registry-livestock.ts`), while the sale path passes
  `MILK_SCC_THRESHOLDS.limit` (750) and the calibrated table penalises 350–500k
  and rejects at 750k. The 400–750k penalized band is therefore unreachable
  through `collect`, one parlor-calibration lapse (+120 SCC) can flip a healthy
  herd into a full dump, and the `get_herd_status`/`milk_test` descriptions still
  say "SCC discount tiers 200k/400k".
- `run_herd_diagnostic kind=scc` setting `mastitis: 0` on a clean test can clear a
  previously recorded case count; worth confirming intent (not separately ranked).
- No runtime probe of the schedule→diagnostic→treatment→sale chain was run.

## Post-remediation (2026-12-31)

- **MC-05 — fixed:** collect now passes `MILK_SCC_THRESHOLDS.limit` (750) to
  `milkAndBlock`; the 450k penalty band collects as `OK` and 750k dumps as
  `SCC_DUMPED`. The stale `200k/400k` description text was updated.
- **MC-11 — fixed:** an SCC diagnostic stamps
  `componentTestYearIndex`/`componentTestDay` on the herd.
