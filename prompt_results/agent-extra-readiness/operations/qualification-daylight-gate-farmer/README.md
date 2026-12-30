# The qualification-daylight-gate farmer

Audit of FarmBench's qualified, non-fatigued, daylight operator gate for
`prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md`.

Prompt: `prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current source tree and fixed-seed
`--seed 1` engine/dispatcher probes under `probes/`.

## Overall verdict

**Pass with agent-facing defects.** In the live scheduler, the qualification,
fatigue (>= 90) and daylight gates are real, wired and observable through
`get_observation`: unqualified and exhausted operators are refused at activation,
are not bound by auto-dispatch, and no progress occurs at zero daylight hours.
Across a fixed-seed 1,460-tick crop year, all 11 progress events and all 12
bindings were made by a qualified operator during daylight; the unqualified spray
order stayed queued all year.

Three seams leak:

1. **Daylight is not enforced at explicit activation** (High) — an operator can
   be bound at a zero-field-hour evening; the order reports `active` while doing
   no work through the night, holding the hand and machine.
2. **The 1.5x daily shift cap is bypassed by auto-dispatch** (Medium) — a worker
   or owner already at the daily cap can bind a fresh queued order and work the
   next phase (probe: 12 h used -> 17.5 h worked).
3. **Scheduler/status reads omit gate truth** (Low) — `get_action_capacity`,
   `manage_workforce status` and `get_work_orders` hide some of daylight, fatigue
   and qualification that `get_observation` publishes.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works via `get_observation`; status tools omit gate truth | `source-verified`, `runtime-probed` |
| [02 Qualification gate](02-qualification-gate.md) | Works — skill, specialty, certs and authority gate binding and dispatch | `source-verified`, `runtime-probed`, `test-verified` |
| [03 Fatigue gate](03-fatigue-gate.md) | Fatigue >= 90 works; daily shift cap leaks in auto-dispatch | `source-verified`, `runtime-probed` |
| [04 Daylight gate](04-daylight-gate.md) | Works in dispatch/progress; bypassed by explicit activation | `source-verified`, `runtime-probed` |
| [05 Queue selection](05-queue-selection.md) | Works — next eligible order binds, no qualified order skipped | `source-verified`, `runtime-probed`, `test-verified` |
| [06 System wiring](06-system-wiring.md) | Works — gates are wired into the live scheduler tick | `source-verified`, `runtime-probed`, `test-verified` |
| [07 Negative probe](07-negative-probe.md) | Works — unqualified/fatigued operators do not bind | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Seed-1 1,460-tick year shows zero gate violations | `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-qualification-gate.md](02-qualification-gate.md),
  [03-fatigue-gate.md](03-fatigue-gate.md), [04-daylight-gate.md](04-daylight-gate.md),
  [05-queue-selection.md](05-queue-selection.md), [06-system-wiring.md](06-system-wiring.md),
  [07-negative-probe.md](07-negative-probe.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes: `probes/probe-orientation.seed1.ts|out`, `probes/probe-gates.seed1.ts|out`,
  `probes/probe-queue.seed1.ts|out`, `probes/probe-limits.seed1.ts|out`,
  `probes/probe-year.seed1.ts|out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed probes),
  `test-verified`, `docs-verified`.
- The full 365-day dispatcher runs at ~2.7 s per tick in this environment, so a
  live 1,460-tick dispatcher year would take roughly 65 minutes and was not run.
  Year-scale evidence uses a fixed-seed `--seed 1`, 1,460-tick loop of the live
  `createSchedulerSystem` with the same `capacityResourcesForState` /
  `phaseCapacity` derivation the dispatcher uses, plus short dispatcher probes
  for tool-surface refusals. See [verification.md](verification.md).

