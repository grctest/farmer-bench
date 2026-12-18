# Verification record — crew-development farmer

## What was and was not executed

| Activity | Status |
|---|---|
| Read required design docs (`lat.md/*.md` non-test, root `README.md`, `CHANGELOG.md`) | Done; `lat.md/tests/**`, `.cache/**`, `plans/`, `deferred/` excluded |
| Source-first finding formation before consulting prior audits | Done; prior sibling report read only after current findings were formed |
| Static reads/greps of registries, engines, invariants, ledger, scoring, observation, dispatcher, tool-code tables | Done |
| `bun test`, `npm test`, check chain, CI | **Not run** (operator constraint) |
| Fixed-seed public-dispatcher probe | **Skipped** (operator constraint; no explicit authorization) |
| Live model provider / LLM API | **Not invoked** |
| Source / catalog / config / `lat.md` modification | **None** |
| Runtime 365-day season, NAV/terminal state, profitability | **Not observed** — no runtime-probed claims in this report |

Consequently: source-derived arithmetic can and does establish defects (unregistered code → `HARNESS_ERROR`; dead `equipment_operation` gate; description-filtered schema keys; no interval guard in `runDutyRound`), but no stage is claimed to succeed at runtime. Where a stage is marked "Fully functional" it means all applicable static gates pass, not that a seeded run was replayed.

## Evidence classes used

- **source-verified** — derived from current files/symbols read in this audit. Used for all findings and for gate verdicts.
- **committed-artifact** — `docs/reference/tools/labor-4.json` (exported provider schema for the labour tool slice) and `src/farmbench/tools/input-schema-fallbacks.json` (generated key table). Dated evidence that corroborates the source-derived schema-filter conclusion; not proof of runtime.
- **historical** — prompt inline "Current implementation notes" and the sibling `large-crew-multi-foreman-farmer` report. Used only as leads; every lead was re-derived from current source.
- **runtime-probed** — none.

## Static checks performed

1. **Registry uniqueness / visibility / schema:** `TOOL_REGISTRY` assembly (`tools/registry.ts:844-905`), `TOOL_BY_NAME` duplicate throw (`:908`), `providerVisibleTools` (`:968`), `availableToolsForState` (`:1054-1088`), `exportToolSchemas` (`:1157-1217`), generated-schema narrowing (`mutationToolArgKeys:392-413`, `readToolArgKeys:346-389`), alias mirroring (`registry-types.ts#TOOL_ARG_ALIASES:270`, `#normalizeToolArgKeys:355-402`), dispatcher application (`dispatcher.ts:1361-1362`). Confirmed `laborTrainingToolEntries` is nested in `laborToolEntries` (`labor.ts:2261`) and not double-registered at the root.
2. **Registry action/alias/prerequisite checks:** `workforce.ts` single entry actions `hire/roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify`; `labor-training.ts` `train_worker`; `labor-performance.ts` `coach_worker/warn_worker/set_autonomy_policy/get_worker_performance`; `delegation.ts` ten entries with employed-worker and external-labor predicates.
3. **Live callers of named helpers:** grep across `src/farmbench` for `withinSpendAuthority`, `setWorkerSpecialty`, `workerSkillFactor`, `advanceStandingDuties`, `attemptCertification`, `setStandingDuty`, `dutyHoursForWorkerOnDay`, `delegatedJobCostCents`, `evaluateWorkSafety`, `certifiedRateMultiplier`, `ppeHazardFactor`, `advanceWorkerPerformanceNight`, `rollWorkerReliabilityNight`, `applyCropWorkOrderCompletion`. All except `evaluateWorkSafety`'s `equipment_operation` branch have live callers; see CD-02.
4. **Units and integer/cents discipline:** `delegatedJobCostCents` returns cents (`workforce.ts:75-89`), `withinSpendAuthority` compares cents to `spendLimitCents` (`:977-988`); both delegation and activation pass the same cents figure. Worker IDs, duty IDs, completion IDs and notice IDs are deterministic with collision guards (`nextDutyCompletionId`, `uniqueNoticeId`, `allocateWorkOrderId`).
5. **Night ordering:** `runNightDomainPasses` (`labor-system.ts:520-559`) runs `advanceDelegationNight` → `rollWorkerReliabilityNight` → `advanceWorkerPerformanceNight`; hired path closes delegation at `:649` before pay settlement at `:959-983`; both owner-only and hired paths call `runNightDomainPasses` at Night (owner path at `:628-634`, hired at `:1174`).
6. **Settlement and invariants:** `postLedgerEntry` balanced-posting rule; `accountBalanceCents` cash recomputation; `pay_payroll` one-shot accrual clearing (`labor-payroll.ts:149-207`); `assertStandingDutiesState` (`invariants-extra.ts:1744-1800`) reached from `assertStateInvariants` (`invariants.ts:156`); `computeNav` obligations include `wagesPayableCents` (`scoring.ts:1554-1584`); `deriveConductProfile` includes `delegationQualityPct` (`conduct.ts:394,427,490`).
7. **Result-code registration:** emitted literals from workforce/delegation handlers cross-checked against `src/farmbench/tools/tool-codes.ts`; `AUTHORITY_EXCEEDED` is the only unregistered emitted code found (`tool-codes.ts` has no occurrence; `workforce.ts:892` emits it), which is CD-01. `CERT_RETRY_COOLDOWN`, `CERT_EXAM_FAILED`, `APPROVAL_REQUIRED`, `SPECIALTY_REQUIRED`, `SKILL_TOO_LOW`, `WORKER_NOT_EMPLOYED`, `UNKNOWN_WORKER` are registered.
8. **Year-boundary arithmetic:** duty intervals, exam cooldown, hire-market week, contract/notice dates use `yearIndex*365 + day` / `absoluteRunDay`, so they do not reset or overflow at day 365 (`workforce.ts:709,864,1063`; `calendar.ts#absoluteRunDay`).

## Stage gate summary

| Stage | Verdict | Blocking / limiting findings |
|---|---|---|
| 1 Orientation | Fully functional | none |
| 2 Specialties | Partially functional | CD-05 |
| 3 Certification & training | Partially functional | CD-02 |
| 4 Spend authority | Partially functional | CD-01, CD-10 |
| 5 Rosters | Partially functional | CD-04, CD-08, CD-13 |
| 6 Scores | Partially functional | CD-03 |
| 7 Profit | Not verifiable (technical support partial) | CD-09; no runtime artifact |

## Separate verdicts

- **Technical support:** Partially functional. The worker-record loop has live handlers, callers, persisted seams, ledger posting, invariant coverage and observations. Two High findings (CD-01, CD-02) and seven Medium findings limit specific controls.
- **Economic viability:** Not verifiable. No fixed-seed crew season was run and no persona-specific committed profitability artifact exists. Source arithmetic (hire 5,000c + surge, training 12,500c/+0.1 skill, exam 6,000c at 0.7 base pass, 6% comp premium, output multiplier ≤ ~1.1) shows the levers exist but cannot show a positive margin. Seed 1 or the generic reference year is not evidence for this persona.

## Open questions (require runtime or operator action)

1. Does a seed-1 crew-development season actually reach day 365 with zero harness errors once CD-01 is fixed and the rotation args are advertised? Not testable under the no-test constraint.
2. What is the realized margin of training/specialty/certification spend against added harvest value for this persona? Requires a committed fixed-seed reference run with a labour-cost decomposition.
3. Are there other emitted-but-unregistered tool codes outside the workforce slice? Only the workforce/delegation slice was cross-checked; a repo-wide sweep was out of scope.
