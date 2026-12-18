# Stage 8 — Evidence and settlement (365-day year)

**Question:** does a fixed-seed 365-day year produce observable evidence that the protections
hold, or is it cosmetic?

**Answer:** the engine/runner has a real 365-day, fixed-seed settlement and artifact chain, and
the protections are wired into that path. Per operator constraint this audit did **not** execute a
fixed-seed dispatcher probe (`--seed 1`) or any test; runtime behavior is therefore not
re-probed here, and verdicts rest on static file/symbol evidence plus committed artifacts.

## The settlement/evidence chain (source-verified / committed-artifact)

- Calendar horizon: `core/calendar.ts#DAYS_PER_CROP_YEAR` = 365, `PHASES_PER_DAY` = 4,
  `TICKS_PER_CROP_YEAR` = 1460 (`lat.md/simulation.md:41–47`, `lat.md/core-primitives.md:33–39`);
  four interactive phases (10 rounds each) plus 10 reflection rounds = 40 rounds/day
  (`lat.md/tools.md` / `lat.md/simulation.md#Phase clock`).
- Fixed seed: `settings.ts#resolveSeed` returns fallback `'1'` in the default `fixed` seed mode
  (`lat.md/public-api.md:39–41`); season plans expand seeds into attempts
  (`season/manager.ts#planSeasonAttempts`, `lat.md/season-workflows.md:9–17`).
- Dispatcher/no-op driver: `runner/dispatcher-scripted.ts#runDispatcherNoopYears` requests
  `years * 1460` steps and stops on bankruptcy (`lat.md/runner-internals.md:55–61`).
- Reference year: `docs/reference/scripted-year-baseline.json` records fixed-seed 365-day
  results and is verified by `scripts/check-reference-year.ts` (committed artifacts;
  `lat.md/validity-evidence.md:7–13`). Profits are negative in that artifact — the benchmark is
  deliberately not trivially profitable, so "profitable year" is not the lens here.
- Protection evidence on the live path: lock returns `LIMIT_REACHED` + recovery metadata and
  clears at phase advance (`dispatcher.ts:1153–1165,1331–1343,824–825,1504–1505`);
  `get_observation` results carry `phaseLocks` (`:1644–1649`); deadlines are settlement-backed
  observation inputs (`observe.ts:4688,4693–4696`); dry runs return the original state with a
  digest (`dry-run.ts:27–57`, test `dry-run-safety.test.ts:14–37`).

## Coverage gap

- **F8 [Low]** No committed test asserts the agent-visible lock `phaseLocks` on a
  `get_observation` result, no observation-level deadline diff test exists, and the lock test
  pins the literal `'next phase'` (`tests/unit/runner/m6-hardening.test.ts:26`) while no test
  checks the horizon-`LIMIT_REACHED` distinction. A grep of `tests/**/*.ts` for `phaseLocks`,
  `clearingPhase` or `expectedRecoveryTick` returns only the `m6-hardening` literal assertion.
  Fix: add a dispatcher test that (a) provokes the lock and asserts `get_observation` data
  carries `phaseLocks` with `clearingPhase`/`expectedRecoveryTick`, (b) diffs observations across
  a phase boundary for deadlines, and (c) distinguishes horizon `LIMIT_REACHED` from lock.

**Evidence:** source-verified (`dispatcher.ts`, `observe.ts`, `dry-run.ts`, `calendar.ts`, `settings.ts`);
committed-artifact for baseline/tests. **Runtime not re-probed** (no tests, no `--seed 1` run).
