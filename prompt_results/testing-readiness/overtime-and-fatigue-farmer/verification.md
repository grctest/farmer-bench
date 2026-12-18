# Verification - overtime-and-fatigue farmer

## Read

- Prompt file fully.
- Design docs: `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`,
  `lat.md/scheduler.md`, `lat.md/scoring.md`, `lat.md/architecture.md`,
  `lat.md/state-model.md`; root `README.md`.
- Source: `engine/labor.ts` (fatigue, availability, settlement, daily cap, withholding
  invariant), `engine/labor-system.ts` (Night cycle, payroll settlement),
  `engine/delegation.ts` (verifyTask, Night delegation), `engine/labour-ramp.ts` (full),
  `engine/scheduler/capacity.ts` (capacity derivation, reserve, slot helpers),
  `engine/task-assignments.ts` (chore planning), `tools/registry/labor.ts` (chore
  application), `tools/registry/animal-care.ts`, `tools/livestock/registry-livestock.ts`,
  `tools/registry/field-work.ts` (daily-cap call sites), `engine/workforce.ts` (duty gates).

## Runtime probes

- `bun /tmp/opencode/probe-30.ts` - pure helpers only: `fatigueGainForHours` split vs whole
  day, `workerAvailable` at high fatigue, `NIGHT_FATIGUE_RECOVERY_POINTS`, onboarding ramp
  and remaining days, `schedulableCrewSlots` across reserves, `settleWorkerPay` on a
  failed review. No test suite and no model provider.

## Not probed

- No full multi-year scored run, no `bun test`/coverage/golden chain (forbidden by the
  brief). Consecutive-day fatigue accumulation through the live labour system was verified
  by source reading (`dailyLaborCycle`, `nightFatigueAfterRecovery`, dispatch gates), not
  by a season run.
- Payroll cash settlement through `pay_payroll` was not driven at runtime.

## Commands used

```
bun /tmp/opencode/probe-30.ts
```
