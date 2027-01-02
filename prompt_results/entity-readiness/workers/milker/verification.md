# Verification — milker

Date: 2026-12-30. Tree: current `src/` + `lat.md/` (no edits made to either).

## Method

1. Read the design docs required by the prompt (`lat.md/*.md`, root `README.md`
   and `CHANGELOG.md`), focusing on `machinery-labor`, `livestock`,
   `livestock-systems`, `scheduler`, `state-seams`, `compliance-trade`,
   `community-welfare`, `finance`, `scoring`, `invariants`, `tool-catalog` and
   the tool docs.
2. Traced the milker end to end from `TOOL_REGISTRY` →
   `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
   `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler →
   engine mutation → scheduler/Night → observation → ledger/scoring →
   invariants.
3. Searched every caller of each named helper and checked reachability rather
   than symbol existence alone.
4. Read `tests/unit/entity-readiness/workers-milker.test.ts` as
   **committed-artifact** evidence for intended behaviour and for the gaps its
   helper (`replenishMilk`) hides.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | all behavioural findings and stage verdicts |
| `committed-artifact` | `tests/unit/entity-readiness/workers-milker.test.ts` expectations (MK-01…MK-11) |
| `historical` | the prompt's post-remediation notes (recorded, not re-trusted) |
| `runtime-probed` | **none** |

## Reproducibility metadata

- No fixed-seed public-dispatcher probe was authorised or run, so no seed,
  ruleset, opening scenario or 365-day horizon is claimed.
- Committed test artifacts read used `seed = "workers-milker"`,
  `buildStartingState(catalog)` (default `standard` ruleset) and a single Night
  tick; they are dated evidence, not proof of today's runtime ordering.
- No `bun test`, full check chain or live model provider was executed.

## Anchor resolution (all source-verified)

| Anchor | Present |
|---|---|
| `engine/workforce.ts#WORKER_SPECIALTIES` | yes |
| `engine/workforce.ts#workerSkillFactor` | yes |
| `engine/workforce.ts#setStandingDuty` | yes |
| `engine/workforce.ts#CERT_EXAM_IDS` | yes |
| `engine/workforce.ts#attemptCertification` | yes |
| `engine/workforce.ts#setWorkerSpecialty` | yes |
| `engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes |
| `engine/labor.ts#WorkerState` | yes |
| `engine/labor.ts#workerAvailable` | yes |
| `engine/labor.ts#updateWorkerDay` | yes |
| `engine/labor.ts#settleWorkerPay` | yes |
| `engine/labor-system.ts#createLaborSystem` | yes |
| `engine/labor-system.ts#runNightDomainPasses` | yes (module-private) |
| `engine/labor-system.ts#rollInjury` | yes (module-private) |
| `engine/labour-management.ts#hireWorker` | yes |
| `engine/labour-management.ts#trainWorker` | yes |
| `engine/labour-management.ts#payrollPenaltyCents` | yes |
| `engine/labour-management.ts#workersCompPremiumCents` | yes |
| `engine/labour-ramp.ts#ONBOARDING_RAMP_DAYS` | yes |
| `engine/task-assignments.ts#TASK_KIND_SPECS` | yes |
| `engine/task-assignments.ts#noShowProbFor` | yes |
| `engine/scheduler/capacity.ts#capacityResourcesForState` | yes |
| `engine/scheduler/index.ts#operatorQualifiedForOperation` | yes |
| `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes (`milking: 'milker'`) |
| `engine/delegation.ts#delegateWorkOrder` | yes |
| `engine/delegation.ts#verifyTask` | yes |
| `engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes |
| `engine/crew-morale.ts#moraleBand` | yes |
| `engine/crew-morale.ts#resignationRisk` | yes |
| `engine/worker-performance.ts#workerPerformanceTier` | yes |
| `engine/worker-performance.ts#coachWorker` | yes |
| `engine/worker-performance.ts#warnWorker` | yes |
| `engine/worker-performance.ts#setAutonomyPolicy` | yes |
| `engine/reputation.ts#regulatorStandingView` | yes |
| `engine/work-windows.ts#workWindowGateForOrder` | yes |
| `tools/registry/labor.ts#laborToolEntries` | yes |
| `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes |
| `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes |
| `tools/registry/workforce.ts#workforceToolEntries` | yes |
| `engine/tick.ts#runTick` | yes |
| `engine/observe.ts#buildObservation` | yes |
| `engine/ledger.ts#postLedgerEntry` | yes |
| `engine/scoring.ts#scoreFarmRun` | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes |

## Stage 3 checklist coverage

| Section 3 stage | Result | Document |
|---|---|---|
| 1 identity / assignment | functional; seam-only storage (MILK-02) | [stage-01](stage-01-identity-and-assignment.md) |
| 2 assignment / conditions | gating functional; fatigue inert (MILK-08) | [stage-02](stage-02-assignment-and-conditions.md) |
| 3 skills / certs / training | functional | [stage-03](stage-03-skills-certs-training.md) |
| 4 scheduling / cadence | functional; fatigue/busy inert (MILK-08, MILK-09) | [stage-04](stage-04-scheduling-capacity-cadence.md) |
| 5 task assignment / review | **no reachable path** (MILK-03) | [stage-05](stage-05-task-assignment-review-delegation.md) |
| 6 payroll / morale | functional (MILK-11 low) | [stage-06](stage-06-payroll-morale-retention.md) |
| 7 safety / PPE / health | functional; injury inert at 2× (MILK-08) | [stage-07](stage-07-safety-ppe-health.md) |
| 8 performance / coaching | **inert** (MILK-07) | [stage-08](stage-08-performance-coaching-autonomy.md) |
| 9 duties / state interactions | functional; volume/stall + busy gate partial (MILK-01, MILK-09) | [stage-09](stage-09-duties-and-state-interactions.md) |
| 10 failure modes | fail-safe; queued flag inert (MILK-06) | [stage-10](stage-10-failure-modes.md) |
| 11 observation / next tool | observable; one wrong pointer (MILK-05) | [stage-11](stage-11-observation-and-enabling-tool.md) |
| 12 economics / invariants | not established; not runtime-probed | [stage-12](stage-12-economics-invariants-repeatability.md) |

## What was not verified

- No fixed-seed 365-day (1,460-tick) run; no terminal-state reachability claim.
- No runtime check that `manage_workforce action=specialty` then
  `manage_livestock collect` returns `OK` in today's dispatcher.
- No economic viability claim (see [07-repeatable-economical.md](07-repeatable-economical.md)).

## Implementation verification (2026-01-02)

Exact commands run and results (targeted only; no whole-repo type check, no
golden regeneration, no 365-day run):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-milker.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/entity-readiness/workers-milker-implementation.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/enh-parlor-sessions.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/engine/milking-wage-per-day.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/engine/milking-wage-sessions.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-milking-parlor.test.ts` | 26 pass / 0 fail |
| `bun test tests/unit/engine/workforce.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/worker-performance.test.ts` | 12 pass / 0 fail |
| `bun test tests/dairy-observation.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/engine/invariants-wave10-livestock.test.ts` | 10 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-11.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/engine/work-order-lifecycle-farmer.test.ts` | 10 pass / 0 fail (stale `milking` enablingTool expectation updated to `manage_livestock action=collect`) |
| `lat check code-refs -- lat.md` | no errors in `lat.md/machinery-labor.md`; 278 pre-existing errors in `lat.md/tests/**` (unrelated) |

Not run / environment-limited:
- No 365-day fixed-seed run (environment-limited, per instructions).
- `bun run types` (whole-repo type check) not run; touched paths were exercised
  through the targeted Bun test suites above.

Pre-existing unrelated failures observed while spot-checking:
- `tests/unit/engine/dairy-consequences.test.ts` M4 fails with `STRUCTURE_FAILED`
  in value-added cheese processing (not touched by this work).
- `tests/unit/tools/registry-inventory.test.ts` canonical tool union differs by
  two other entity tools (not touched by this work).
- `tests/owner-labour.test.ts` EB-054 night exposure fatigue debit fails (not
  touched by this work).

### MILK-09 blocked evidence

Attempting the report's fix — writing `parlorSessionCows: sessionCows +
requestedCows` in `collectLivestock` — produced these failures:

- `bun test tests/unit/engine/enh-parlor-sessions.test.ts` → 1 fail:
  `NEW-01 parlor session release > an 18-cow herd is milked across three rounds
  of six in one day` — Expected `parlorSessionCows` 0, Received 6.
- `bun test tests/unit/engine/milking-wage-per-day.test.ts` → 4 fail with
  `PARLOR_BUSY` on the second same-day session of a 4-cow herd in a 6-stall
  parlour.

The committed session-release contract (NEW-01) intentionally frees the stalls
after each round so herds larger than the stall count can be milked. The
cumulative counter would cap every herd at `stalls` cows per day. The change was
reverted; `parlorSessionCows` stays 0 after a successful round while the
`PARLOR_BUSY` refusal remains reachable from a persisted full session (covered
by the NEW-01 negative test).
