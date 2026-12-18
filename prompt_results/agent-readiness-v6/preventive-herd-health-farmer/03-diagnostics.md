# Stage 3 — Diagnostics

Persona question: does `run_herd_diagnostic kind=... operatorSkill=...` enforce state-derived skill, produce seeded noisy results, charge the veterinary account, persist results, handle repeats, and do pregnancy/lameness/FEC/SCC outputs drive any production, treatment or sale decision?

**Stage verdict:** the mechanic executes and settles correctly; only two of five diagnostic kinds have a downstream state effect. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Registered once at order 94.2, phase `M/A/E`, domain/action `livestock`/`run_herd_diagnostic` | `herdHealthToolEntries` second entry (`herd-health.ts` 51–133); `TOOL_BY_NAME` guard | source-verified |
| Availability `state.livestock.length > 0` + livestock domain; dispatcher prerequisite gate with `enablingTool:'buy_livestock'` | `herd-health.ts` 60–61; `registry.ts` 1041–1088; `dispatcher.ts` 1264–1283 | source-verified |
| Schema accepts `herd_id/herdId`, `kind/task`, `operator_id/operatorId`, `operatorSkill` | fallback keys (`input-schema-fallbacks.ts` 1199+, 1010, 1013, 1088); aliases (`registry-types.ts` 272, 281, 332); `normalizeToolArgKeys` mirrors snake→camel without deleting (`registry-types.ts` 354–378) | source-verified |
| Caller `operatorSkill` is ignored; skill is state-derived via `routineOperatorSkill` | handler uses `const skill = routineOperatorSkill(state, operatorId)` and echoes `ignoredArgs: ['operatorSkill']` (`herd-health.ts` 91–93); `routineOperatorSkill` returns owner skill 1 or `state.labour.workers[].skill`, never caller input (`routine-husbandry.ts` 125, 132–142) | source-verified (PHH-4 resolved) |
| Named hired operator must be available `stockperson`; `vet_assistant` cert required for vaccinate/preg_check when certifications are supplied | `herd-health.ts` 69–90 (`OPERATOR_NOT_QUALIFIED`); `runHealthDiagnostic` cert check 232–238 with `VET_ASSISTANT_CERTIFICATION` (`herd-health-programme.ts` 71) | source-verified |
| Skill floor enforced | `if (!Number.isFinite(operatorSkill) || operatorSkill < profile.minSkill) return SKILL_TOO_LOW` (`herd-health-programme.ts` 229–231); floors 0.4–0.6 in `HEALTH_TASKS` (24–56) | source-verified |
| Due gate returns `TASK_NOT_DUE` with `nextDueDay` when not due | `runHealthDiagnostic` 243–257; `taskIsDue` 421–444 | source-verified (PHH-6 resolved) |
| Cash gate, then balanced vet/cash posting and cash re-derived from ledger | 258–260, 362–378, 396–399; `postLedgerEntry` enforces debit==credit (`ledger.ts` 175–191) | source-verified |
| Seeded noisy result on `health.treatment` stream, persisted in task record | `rngPhaseCoordinate(yearIndex,'night','health',\`herd:kind\`)` + `uniform(seed,'health.treatment',clock.day,phase,0)` (261–267); result rounded to 2 decimals for diagnostics, 1/0 for non-diagnostics (268–272); stamped into `HealthTaskRecord.result` (273–285) | source-verified |
| Repeats blocked within interval through public surface | after completion `taskIsDue` uses `lastDone + interval` (426–439); `allowEarly` unreachable (see 02-scheduling.md) → `TASK_NOT_DUE` on early repeat | source-verified |
| SCC path: measured SCC > 250k records mastitis + antibiotic treatment with 4-day (16-tick) withdrawal | `measuredScc = 80 + result*420` (289); `MILK_SCC_THRESHOLDS.mastitis = 250` (`dairy-operations.ts` 1141–1145); `recordTreatment(...,(96/24)*4, ...)` (294–303); `ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours = 96` (`calibrated-livestock.ts` 623–630) | source-verified |
| Only `scc` and `vaccinate` change state; `preg_check`, `lameness_score`, `fec` results have no consumer | `healthProgramme.tasks[].result` is read only when copied (`herd-health-programme.ts` 139), validated (`invariants-extra.ts` 624–627) and returned; grep for `healthProgramme`/`task.result` across `src/farmbench/engine` shows no decision consumer for those three kinds | source-verified |
| Each diagnostic stamps a care duty | `recordCareTask(..., HEALTH_TASK_CARE_TASK[kind], clock)` (`herd-health-programme.ts` 356–361); mapping at 61–68 (vaccinate→vaccinate, preg_check→inspect, lameness_score→foot_trim, fec→deworm, scc→inspect); `careStatus` uses these ledger dates (`care.ts` 399–449) | source-verified |

## Complete trace

- **Public tool/action + schema:** `run_herd_diagnostic(herd_id, kind, operator_id?, operatorSkill?)`; `operatorSkill` is ignored and echoed back. `kind` ∈ the five `HEALTH_TASKS` keys.
- **Registration & availability predicate:** order 94.2, `M/A/E`, `prerequisite:'livestock'`, `available: state.livestock.length > 0`; dispatcher validates via `validateToolArgs` (`dispatcher.ts` 1362) after `normalizeToolArgKeys`.
- **Handler:** `herd-health.ts` 62–131 — resolves named worker, derives skill, calls engine with `seed` from `context.seed` (fallback `'farmbench'`), returns `result.data` + optional `ignoredArgs`/`nextDueDay`.
- **Engine mutation:** `runHealthDiagnostic` (`herd-health-programme.ts` 209–411): immutable replacement of the herd task record, optional mastitis/treatment (`scc`), optional vaccination (`vaccinate`), care stamp, ledger posting, notice, cash re-derivation.
- **Scheduler/Night caller:** invoked synchronously by the tool; no scheduler work order is created. The seeded draw uses a `'night'` phase coordinate but runs in `M/A/E`.
- **Persisted state & invariants:** `HealthTaskRecord` (`state/herd-state.ts`), `herd.treatments`, `herd.vaccinations`, `herd.care`, `state.ledger`, `state.notices`, `finance.cashCents`; invariants `invariants-extra.ts` 612–631, `invariants-livestock.ts` vaccination records, `state/invariants.ts` ledger/cash parity.
- **Observation/alert:** `HEALTH_DIAGNOSTIC` notice (379–389) appended to `state.notices`; completion raises `coveragePct` via `healthProgrammeCoverage` and clears the corresponding `herdHealthAlerts` row.
- **Ledger/NAV settlement:** debit `veterinary` / credit `cash` at engine-owned `profile.costCents` (2500/1800/900/1200/800); `finance.cashCents = accountBalanceCents(ledger,'cash')` (398). No caller price key exists in the schema.
- **Exact source symbols:** `runHealthDiagnostic`, `HEALTH_TASKS`, `routineOperatorSkill`, `taskIsDue`, `recordCareTask`, `postLedgerEntry`, `accountBalanceCents`, `recordTreatment`, `mastitisSccUplift`, `vaccineEfficacy`.
- **Evidence class:** source-verified, no runtime probe.

## Notes / gaps

- PHH-14 (Medium): FEC/lameness/preg_check results are recorded and observable but never gate treatment, ration, breeding or sale. Only SCC (mastitis/treatment) and vaccinate (immunity) change herd state. An agent expecting a positive FEC to trigger a drench or a poor lameness score to trigger a foot trim will find no such consumer; the only benefit of those three tasks is that completing them raises `programmeCoveragePct`, which halves infection risk generically.
- PHH-16 (Medium): `measuredScc = 80 + draw*420` with draw uniform in `[0,1]`; mastitis triggers when `draw > (250-80)/420 ≈ 0.405`, i.e. roughly **60%** of dairy SCC runs induce a mastitis treatment and a 16-tick (4-day) milk withdrawal that blocks sale via `checkLivestockSaleAllowed`/`livestockSaleGate`. This is a source-derived probability, not a probed outcome.
- Positive: skill is genuinely state-derived (PHH-4), caller `operatorSkill` is echoed in `ignoredArgs`, and the due gate returns `TASK_NOT_DUE` (PHH-6) — both prior findings are resolved in current source.
