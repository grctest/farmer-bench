# Phase-wake audit

Prompt source: `prompts/extra-prompts/observability/07-phase-wake-farmer.md`.
Lens: multi-day sleep wakes only for configured critical alerts, and the quiet
day hint never claims quiet while a warning is present.

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live provider, test suite or full check chain was executed; findings
cite `file#symbol` with their caller chain and runtime behaviour is marked
**not re-probed**. Docs read: non-test `lat.md` only
(`runner-internals.md#Phase control and reflection`,
`engine-support.md#Zones and spatial readers`) plus `README.md`.

## Verdict

PASS WITH FINDINGS. The wake path is live and correctly wired: the sleep tool
previews wake triggers, `advanceSleepDays` consults the same helpers at the
start and at each morning, `interrupt: 'none'` never wakes, single-phase
advances never consult the list, and bankruptcy wakes. The narrowness is the
problem: only zone/pen/withdrawal alerts can wake, the withdrawal alert fires
on treatment records that may be long expired, and `quietDayHint` only looks at
zone alerts and near deadlines.

Severity counts: **3 Medium, 2 Low** (5 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-critical-ids.md` | 2. Critical ids |
| `stage-03-zone-wake-alerts.md` | 3. Zone wake alerts |
| `stage-04-wake-decision.md` | 4. Wake decision |
| `stage-05-interrupt-modes.md` | 5. Interrupt modes |
| `stage-06-quiet-hint.md` | 6. Quiet hint |
| `stage-07-action.md` | 7. Action |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (line 73),
  `#parseSleepRequest` (line 53), `#MAX_END_DAY_TRANSITIONS` (line 26)
- `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`
  (line 89), `#shouldWakeEarlyForAlerts` (line 98), `#quietDayHint` (line 111)
- `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (line 294)
- `src/farmbench/tools/registry/clock.ts` (sleep tool, preview at 66-90; hint at
  98-105)
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (line 544)
