# Prompt: The carryover-resume farmer

Audit of the bounded pause/resume/overdue-cancel slice of FarmBench under the
"paused and overdue orders follow bounded resume and cancel rules" lens.
Re-derived from current source on 2026-12-29 with fixed-seed `--seed 1` probes.

## Verdict

**Pass — all findings implemented and verified (2026-12-31).** The original
2026-12-29 audit flagged one live bypass (repair-completion resume),
unsettled sunk cost, a missing work-window gate on the Night plan, an off-by-one
carry-over observation, an overdue-cap mismatch, a decision-order inversion, an
unguarded/noisy `set_resume_conditions`, a misleading gate code and missing
year-scale carry-over evidence. All of them are now fixed at the root cause and
covered by seed-1 probes and regression tests; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status). The only
item not regenerated is the committed year-scale reference artifact
(`docs/reference/scripted-year-baseline.json`), which was intentionally left
untouched per the task's no-regeneration rule and whose carry-over gap is now
covered by bounded seed-1 regression tests.

Original audit snapshot (2026-12-29, kept for provenance): **Pass with findings
(provisional)** — the published resume/cancel state machine is live and
state-derived: `set_resume_conditions` persists, `resumeConditionsMet` gates on
real engine-derived observations, `autoResumeDecision` runs on manual
resume/activate, day dispatch and the Night re-validation pass, and the
`MACHINE_HOLD_DAYS`/`AUTO_CANCEL_PAUSED_DAYS`/`OVERDUE_AUTO_CANCEL_DAYS` bounds
fire on the exact night boundaries in a seed-1 probe. One live bypass
(repair-completion resume) skipped `autoResumeDecision` entirely, and the
documented "stale pause is auto-cancelled with sunk cost" behaviour never booked
a cost. See [findings-and-fixes.md](findings-and-fixes.md).

- Technical support: 10 findings; 2 high, 4 medium, 4 low.
- Runtime evidence: seed-1 probes executed (public dispatcher + seeded engine
  ticks).
- Year-scale evidence: bounded seed-1 regression tests cover the carry-over
  bounds; the committed 365-day reference artifact is not regenerated (a live
  365-day dispatcher year costs ~14 s per simulated day in this environment;
  see [verification.md](verification.md)).

## Evidence classes

- `source-verified` — file/symbol and live-caller chain traced in `src/`.
- `runtime-probed (dispatcher)` — seed-1 `createRun`/`createSession`/`invokeTool`
  probe under `probes/`.
- `runtime-probed (seeded tick)` — seed-1 `createRun` state driven through the
  real `createSchedulerSystem`/`createMachinerySystem` tick with a constructed
  clock.
- `reference-artifact` — committed file under `docs/reference/`.

## Report contents

- [verification.md](verification.md) — method, environment limits, probe list, source anchor check.
- [01-orientation.md](01-orientation.md) — what the agent can see about paused/overdue orders.
- [02-set-conditions.md](02-set-conditions.md) — `set_resume_conditions` persistence and schema.
- [03-condition-check.md](03-condition-check.md) — `resumeConditionsMet` gating and observed-state derivation.
- [04-auto-resume.md](04-auto-resume.md) — `autoResumeDecision` on every path.
- [05-machine-hold.md](05-machine-hold.md) — `MACHINE_HOLD_DAYS` semantics and release.
- [06-overdue-cancel.md](06-overdue-cancel.md) — overdue bump and auto-cancel bounds.
- [07-bypass-probe.md](07-bypass-probe.md) — generic cancel, night pass and repair-completion bypass.
- [08-evidence-settlement.md](08-evidence-settlement.md) — settlement, telemetry and year-scale evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Probes

- [probes/probe-orientation-conditions.seed1.ts](probes/probe-orientation-conditions.seed1.ts)
- [probes/probe-night-bounds.seed1.ts](probes/probe-night-bounds.seed1.ts)
- [probes/probe-repair-bypass.seed1.ts](probes/probe-repair-bypass.seed1.ts)

Each probe has a matching `.out` captured from the current tree.

Post-fix evidence captured on 2026-12-31 without overwriting the original
`*.seed1.out` files:

- [probes/probe-orientation-conditions.postfix.ts](probes/probe-orientation-conditions.postfix.ts)
  / `.postfix.out` — `paused_weather` for a storm reason,
  `carryoverHasResumeConditions: true`, `RESUME_CONDITIONS_UNMET`, clear/resume OK.
- [probes/probe-night-bounds.postfix.out](probes/probe-night-bounds.postfix.out)
  — stale cancel posts a ledger entry, overdue cancel at 21 overdue days.
- [probes/probe-repair-bypass.postfix.out](probes/probe-repair-bypass.postfix.out)
  — over-cap repair-completion order is `cancelled`, not `active`.
