# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/extra-prompts/observability/07-phase-wake-farmer.md`, with `--seed 1` dispatcher probes. Every finding below cites either a source symbol + live-caller chain or the probe that observed it.

## Severity-ranked findings

### F1 — High — Quiet-day hint ignores non-zone warnings

**Evidence:** `runtime-probed` (seed 1 day 1, `/tmp/pw_probes/p07-alert-hint-coherence.out`):
`quietDayHint` is non-null while `get_observation` carries 18 alerts, including `severity: "high"` (`reserve:feed:H-001`) and 11 `medium` alerts.

**Cause:** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` line 154 only checks `buildZoneAlerts(state)` for warn/critical; it does not read the wider observation alert set. The hint text is scoped to "zone, work-order and near-term deadline checks", but the field name and the prompt's requirement ("never claims quiet while a warning is present") make the signal misleading.

**Fix:** in `quietDayHint`, also return `null` when any `buildObservation(state).alerts` entry is critical/high (or accept an injected alert list and pass the observation alerts from the caller), or rename the field to `quiet_zone_day_hint` and state the scope in the message.

### F2 — Medium — `quiet_day_hint` is not part of `buildObservation`

**Evidence:** `runtime-probed` (`/tmp/pw_probes/p01-exposure.out`): `get_observation` returns 59 top-level keys and none is `quiet_day_hint`/`quietDay`; the only surface is `end_phase`'s morning result (`src/farmbench/tools/registry/clock.ts:101-102`).

**Effect:** after waking into a new morning, the agent's observation carries no hint; it only sees one if it calls `end_phase` (which leaves that morning). An agent that inspects the observation before deciding whether to sleep never sees the hint that the mechanic promises.

**Fix:** add `quietDay` / `quiet_day_hint` to `Observation` in `src/farmbench/engine/observe.ts#buildObservation`, sourced from `src/farmbench/engine/realism/zone-observation.ts#quietDayHint`. Keep the `end_phase` copy for compatibility.

### F3 — Medium — `sleep.quietDay` is computed from the pre-sleep state

**Evidence:** `runtime-probed` (`/tmp/pw_probes/p04-sleep.out`, `staleQuietDay`): obligation due day 6 → day 1 reports `preQuiet: true`, sleep outcome `reportedQuietDay: true`, but the post-sleep day 3 state has `postQuiet: false` (deadline now in 3 days).

**Cause:** `src/farmbench/runner/dispatcher.ts:1715` computes `quietDay: quietDayHint(nextState) !== null`, where `nextState` was captured before `advanceSleepDays`. The post-sleep state is `outcome.run.state`.

**Fix:** change line 1715 to `quietDay: quietDayHint(outcome.run.state) !== null` (and compute any morning hint from the post-sleep state as well).

### F4 — Medium — `wake_in_days: 1` returns a sleep advisory but does not sleep a day

**Evidence:** `runtime-probed` (`/tmp/pw_probes/p01-exposure.out`): `end_phase { wake_in_days: 1 }` returns `sleep: { days: 1, ... }` and `quiet_day_hint`, but the clock goes morning→afternoon (1 tick) and `simulatedDays` is absent because `parseSleepRequest` treats `wakeInDays <= 1` as `null`.

**Cause:** `src/farmbench/tools/registry/clock.ts:43-48` accepts `rawWake >= 1`, while `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (lines 45-53) requires `rawWake > 1`. The schema (`end_phase.inputSchema`) also only says `type: number`.

**Fix:** make the two boundaries agree — either reject `wake_in_days: 1` in the tool handler with `VALIDATION_ERROR` ("must be an integer 2-30") or change `parseSleepRequest` to accept `1` as a one-day sleep. Also tighten the generated schema to `{ type: 'integer', minimum: 2, maximum: 30 }` and `interrupt: enum ['critical','none']`.

### F5 — Low — camelCase `wakeInDays` misses the horizon guard

**Evidence:** `source-verified`: `src/farmbench/runner/dispatcher.ts:1444` checks only `asRecord(args)?.['wake_in_days'] === undefined` before rejecting an `end_phase` at the attempt horizon. `parseSleepRequest` accepts both `wake_in_days` and `wakeInDays`, so a camelCase sleep at the horizon is rejected with `LIMIT_REACHED` while the snake_case sleep is clamped by `clampSleepToHorizon`.

**Fix:** replace the raw property check at `dispatcher.ts:1444` with `parseSleepRequest(args) === null` (or check both keys) so aliases behave identically.

### F6 — Low — Stale `end_phase` description references a 2-round floor

**Evidence:** `source-verified`: `src/farmbench/tools/registry/clock.ts:20` ends with "...2-round quiet-day floor preserved", while `src/farmbench/engine/clock.ts#PHASE_WINDOWS` has 10/10/10/0 rounds and `lat.md/simulation.md#Phase clock` publishes those values.

**Fix:** update the description string in `clock.ts:20` to match the published phase budget (and the `wake_in_days` 2-30 range from F4).

### F7 — Low — Tool schema does not constrain `wake_in_days` / `interrupt`

**Evidence:** `source-verified` + probe (`/tmp/pw_probes/p01-exposure.ts` prints the generated `end_phase` input schema): `wake_in_days` is `{"type":"number"}` and `interrupt` is `{"not":{"type":"null"}}`. The agent must read prose to know the range/enum.

**Fix:** declare typed `Type.Integer({minimum:2,maximum:30})` and `Type.Union([Type.Literal('critical'), Type.Literal('none')])` for `end_phase` in the registry schema (or `schema-extras.ts`), so the boundary matches the handler.

## Confirmed non-findings (live-caller checks)

| Symbol | Live caller chain |
|---|---|
| `phase-controller.ts#criticalAlertIds` | `phase-advance.ts#advanceSleepDays` (302, 344) ← `dispatcher.ts:1695` (`end_phase`) |
| `zone-observation.ts#criticalWakeAlerts` | `phase-controller.ts#criticalAlertIds`, `phase-advance.ts:294/336`, `registry/clock.ts:74` |
| `zone-observation.ts#shouldWakeEarlyForAlerts` | `phase-advance.ts:294/336`, `registry/clock.ts:78` |
| `zone-observation.ts#quietDayHint` | `registry/clock.ts:101`, `dispatcher.ts:1715` |
| `phase-controller.ts#parseSleepRequest` | `dispatcher.ts:1692` |
| `engine/observe.ts#buildObservation` | `runner/dispatcher.ts` / provider prompt (`providers/prompt.ts`) |
| `zone-observation.ts#zoneBriefingAlerts` | `observe-views.ts:7597` → `observe.ts:6549` (`alerts`) |

No documented helper in this slice is a published-only symbol with no live caller.

## Out of scope

Farm profitability, succession, unrelated tech trees and home-life systems were not audited, per the prompt guardrails.

