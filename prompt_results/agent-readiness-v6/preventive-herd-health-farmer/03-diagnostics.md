# 03 — Diagnostics

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** `run_herd_diagnostic` is registered,
reachable and executes a real, seeded, paid, skill-gated diagnostic. It charges
the veterinary account, persists the result and can drive FEC-drench and
mastitis decisions. Two defects limit it: the not-due / missing-certificate
codes are unregistered and become `HARNESS_ERROR` (PHH-1), and `preg_check` and
`lameness_score` results have no downstream consumer (PHH-9).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `run_herd_diagnostic`, phase `M/A/E`, order 94.2, `domain: 'livestock'`, `prerequisite: 'livestock'`, `available: state.livestock.length > 0` → `registry/herd-health.ts#herdHealthToolEntries` | `source-verified` |
| Exact schema (generated) | keys include `herd_id`, `kind`, `task`, `operator_id`, `operatorSkill`, `skill`, `operator` (and generic fallback keys); `herdId` accepted through alias validation; `allowEarly` **not** declared | `source-verified` |
| Handler | inline `invoke` in `registry/herd-health.ts` (line 54): validates kind, resolves `operatorId`, requires a named non-owner worker to be available and `specialty === 'stockperson'` (`OPERATOR_NOT_QUALIFIED`, `enablingTool: 'manage_workforce'`), derives skill via `routineOperatorSkill`, echoes a supplied `operatorSkill` in `ignoredArgs` | `source-verified` |
| Skill authority | `routineOperatorSkill(state, operatorId)` in `src/farmbench/engine/routine-husbandry.ts` — owner/empty = `OWNER_ROUTINE_SKILL` (1), hired worker = `worker.skill`; caller `operatorSkill` is never used (PHH-4 resolved) | `source-verified` |
| Handler-side certification gate | Only when a named worker is used: passes `namedWorker.certifications`; `runHealthDiagnostic` requires `vet_assistant` for `vaccinate`/`preg_check` else `CERT_REQUIRED` | `source-verified` |
| Engine mutation | `runHealthDiagnostic(state, herdId, kind, operatorSkill, clock, seed, options)` in `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (line 218) | `source-verified` |
| Refusal order | unknown herd → unknown task → skill < `minSkill` (`SKILL_TOO_LOW`) → certification (`CERT_REQUIRED`) → no scheduled task (`UNKNOWN_TASK`) → `taskIsDue` (`TASK_NOT_DUE` + `nextDueDay`/`nextDueYearIndex`/`nextDueDate`) unless `allowEarly` → cash (`INSUFFICIENT_FUNDS`) | `source-verified` |
| Seeded noisy result | `uniform(seed, 'health.treatment', clock.day, rngPhaseCoordinate(yearIndex,'night','health',`${herdId}:${kind}`), 0)`; diagnostic result `round(draw*100)/100` (0..1); vaccinate result is `draw < 0.85 ? 1 : 0` and is **not** the effectiveness authority | `source-verified` |
| Vaccination cold-chain roll | separate `uniform(..., 'vaccine', `${herdId}:${kind}`)` against `vaccineEfficacy(state)`; only a roll below efficacy writes a vaccination record | `source-verified` |
| Charge | `postLedgerEntry` debit `veterinary`, credit `cash`, amount = `HEALTH_TASKS[kind].costCents`; `finance.cashCents` re-derived via `accountBalanceCents(ledger,'cash')`; `veterinary` is a registered expense account in `ledger.ts` | `source-verified` |
| Care ledger write | `recordCareTask` mapped via `HEALTH_TASK_CARE_TASK` (vaccinate→vaccinate, preg_check→inspect, lameness_score→foot_trim, fec→deworm, scc→inspect); applies the care task's `healthDelta` once per day | `source-verified` |
| Persisted state | task record set `status: 'complete'`, `lastDoneYearIndex`, `lastDoneDay`, `result`; SCC also writes `herd.scc`, `herd.mastitis`, `herd.treatments`; vaccination writes `herd.vaccinations` | `source-verified` |
| Invariants | `invariants-extra.ts` bounds task count (12), `dueDay` 1..365, `result` 0..1; `assertStateInvariants` runs after every mutation in the dispatcher | `source-verified` |
| Notice / observation | `HEALTH_DIAGNOSTIC` notice (`uniqueNoticeId`); observation raises `herdHealthAlerts` on overdue tasks | `source-verified` |
| Scheduler / Night caller | none — synchronous action; no Night consumer of the result except via persisted herd state | `source-verified` |

## Downstream consumers of each diagnostic result

| Task | Result consumer | Effect | Evidence |
|---|---|---|---|
| `fec` | `manage_herd_work action=drench` → `derivedFec` in `tools/registry/herd-work.ts` | `fecEpg = round(result * 1500)`, `daysSinceFec`; feeds `drenchEfficacy` clean-out / resistance | `source-verified` |
| `scc` (dairy only) | writes `herd.scc`; consumed by `dairy-operations.ts#deriveMilkComponents`, `milkOutletBlock`, `milkSccDiscountFactor`; > `MILK_SCC_THRESHOLDS.mastitis` records a mastitis treatment with milk-discard withdrawal | milk price/SCC rejection and a sale-blocking withdrawal | `source-verified` |
| `vaccinate` | writes `herd.vaccinations`; consumed by `vaccinationCoverageFor` in `advanceHerdDisease` | reduces new-infection hazard for `respiratory` by up to 25% per effective dose | `source-verified` |
| `preg_check` | none beyond the stored `result` and care `inspect` stamp | **no production, treatment or sale decision** (PHH-9) | `source-verified` |
| `lameness_score` | none beyond the stored `result` and care `foot_trim` (+1 health once/day) | **no production, treatment or sale decision** (PHH-9) | `source-verified` |
| any (non-dairy) `scc` | nothing — the `if (kind === 'scc' && speciesId === 'dairy_cow')` guard skips the block | inert on layers/beef/sheep/swine (PHH-16) | `source-verified` |

## Repeat-call / refusal behaviour

- Same round, same args: dispatcher idempotency cache (`idempotencyKey` includes
  `roundsUsed`) returns the stored envelope without charging again.
- A later round/phase after completion: `taskIsDue` is false ⇒ returns
  `TASK_NOT_DUE` ⇒ **unregistered code** ⇒ `HARNESS_ERROR` + harness fault
  (PHH-1). A reschedule re-opens the task and re-charges (PHH-12).
- Naming a worker without `vet_assistant` for `vaccinate`/`preg_check` returns
  `CERT_REQUIRED` ⇒ also **unregistered** ⇒ `HARNESS_ERROR` (PHH-1).
- Owner path passes no certifications ⇒ the `vet_assistant` requirement is
  never enforced for the owner; likewise `minSkill` cannot fail for the owner
  because `OWNER_ROUTINE_SKILL = 1`.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes | `source-verified` |
| Provider-visible & exported | Yes | `source-verified` |
| Reachable on opening farm | Yes — M/A/E | `source-verified` |
| Caller `operatorSkill` trusted | No — replaced by `routineOperatorSkill`, echoed as `ignoredArgs` | `source-verified` |
| Skill floors enforced | Yes for named workers (`SKILL_TOO_LOW`); owner is always 1 | `source-verified` |
| Noisy seeded results | Yes (deterministic per day/kind/herd) | `source-verified` |
| Veterinary charge posts once per call | Yes — balanced debit/credit; cash from ledger | `source-verified` |
| Result persisted to the task record | Yes | `source-verified` |
| Repeat call rejected safely | Code exists but is unregistered → `HARNESS_ERROR` (PHH-1) | `source-verified` |
| PregCheck / lameness drive a decision | No (PHH-9) | `source-verified` |
| FEC / SCC drive a decision | Yes — drench and milk/SCC/mastitis | `source-verified` |
| Diagnostics may run early | No — `allowEarly` not in schema (PHH-10) | `source-verified` |

## Findings

PHH-1 (High), PHH-5 (Medium), PHH-9 (Medium), PHH-10 (Low), PHH-12 (Medium),
PHH-16 (Low).

