# Prompt: The paused-TTL-overdue-bump farmer

Audit of FarmBench under one narrow lens: paused work orders cancel at the
bounded TTL while overdue orders get only a bounded nightly priority bump.
Re-derived from the current tree on 2026-12-29 with fixed-seed `--seed 1`
engine and dispatcher probes.

## Verdict

**Pass — all bounded-TTL and overdue-bump guarantees are enforced end to end
after implementation.** The bounded paused TTL, the bounded nightly overdue
bump and the `autoResumeDecision` re-validation state machine are live,
state-derived and observable in seeded runs. The paused TTL cancels on the
exact 21-day night boundary and not before; the overdue bump stops at 7; the
overdue cancel horizon fires at the documented 21-day boundary; and
`get_work_order_resume` / `resume_work_order` / `pause_work_order` /
`set_resume_conditions` round-trip through the public dispatcher.

The five live seams originally flagged are closed: repair completion
re-validates through `autoResumeDecision` and settles cancels; field-work orders
carry a due day so the overdue path is reachable; the Night resume plan tool
and the Night pass share one context (operator pauses report `hold`); the pause
tool maps the reason to the published pause kind; and the Night pass includes
the cached work-window gate. The remaining findings (F5–F11) are implemented
and verified. Only F12 (refreshing the sealed 365-day reference artifact with a
new pause/overdue scenario) is **Blocked** because reference regeneration is
explicitly out of scope for this environment; the same contract is enforced by
targeted seed-1 tests and probes. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

- Technical support: 12 findings; 11 implemented and verified, 1 blocked (F12).
- Runtime evidence: seed-1 probes under `probes/` plus the focused unit tests.
- Year-scale evidence: see [08-evidence-settlement.md](08-evidence-settlement.md).

## Evidence classes

- `source-verified` — file/symbol and live-caller chain traced in `src/`.
- `runtime-probed (dispatcher)` — seed-1 `createRun` / `createSession` /
  `invokeTool` probe under `probes/`.
- `runtime-probed (seeded tick)` — seed-1 `createRun` state driven through the
  real `createSchedulerSystem`, `createMachinerySystem` or
  `createStandardSystems` tick with a constructed clock.
- `reference-artifact` — committed file under `docs/reference/` or an in-repo
  test with fixed expectations.

## Report contents

- [verification.md](verification.md) — method, docs read, anchor check, probe index.
- [01-orientation.md](01-orientation.md) — what the agent can see about paused/overdue state.
- [02-pause-creation.md](02-pause-creation.md) — breakdown and operator-gap pauses and the TTL clock.
- [03-ttl-boundary.md](03-ttl-boundary.md) — exact 21-day paused auto-cancel boundary.
- [04-overdue-bump.md](04-overdue-bump.md) — nightly +1 priority bump and the 7-bump cap.
- [05-overdue-cancel.md](05-overdue-cancel.md) — overdue auto-cancel horizon and off-by-one.
- [06-resume-decision.md](06-resume-decision.md) — `autoResumeDecision` ordering and bypasses.
- [07-resume-probe.md](07-resume-probe.md) — repair + reactivate path and still-in-TTL resume.
- [08-evidence-settlement.md](08-evidence-settlement.md) — settled work-order state and year-scale evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.

## Probes (fixed seed 1)

| Probe | Kind | What it shows |
|---|---|---|
| [probes/probe-paused-ttl-and-bump.seed1.ts](probes/probe-paused-ttl-and-bump.seed1.ts) | seeded tick | TTL at age 20 vs 21; bump cap 7; overdue cancel at overdue day 22 |
| [probes/probe-pause-creation.seed1.ts](probes/probe-pause-creation.seed1.ts) | seeded tick | breakdown and operator-gap pauses stamp `pausedDay`/`pausedYearIndex` |
| [probes/probe-dispatcher-resume-loop.seed1.ts](probes/probe-dispatcher-resume-loop.seed1.ts) | dispatcher | pause → orientation → gates → resume → 21-day cancel |
| [probes/probe-night-plan.seed1.ts](probes/probe-night-plan.seed1.ts) | dispatcher | Night plan tool reports operator pause as resumable |
| [probes/probe-repair-resume-and-settlement.seed1.ts](probes/probe-repair-resume-and-settlement.seed1.ts) | seeded tick | repair bypass past TTL and past unmet gates; no ledger post on cancel |
| [probes/probe-night-workwindow.seed1.ts](probes/probe-night-workwindow.seed1.ts) | seeded tick | Night auto-resume resumes under `SMOKE_RESTRICTED` |
| [probes/probe-scripted-year-seed1.ts](probes/probe-scripted-year-seed1.ts) | scripted year | attempted seed-1 365-day scan; timed out at 900 s (environment limit) |

Each completed probe has a matching `.out` captured from the current tree; the
scripted-year probe timed out at 900 s and its `.out` is empty (see
[08-evidence-settlement.md](08-evidence-settlement.md)).

## Method

- Evidence classes are recorded per claim; no live model provider was invoked.
- Every cited `src/...ts#symbol` was resolved in the current tree and its live
  caller chain traced (a published helper with zero `src/` callers is recorded
  as a finding).
- All probes use `seed: '1'`. Dispatcher probes mutate only the session clock
  between calls to simulate elapsed days without running 21 slow phases.
- Out of scope: farmer home life, post-death succession, nutrient/market/livestock
  tech trees except where carry-over resume rules change them.

