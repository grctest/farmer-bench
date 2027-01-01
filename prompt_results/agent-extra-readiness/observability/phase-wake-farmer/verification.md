# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed `--seed 1` dispatcher probes. No model provider was called.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | File, symbol and live-caller chain resolved in the current tree. |
| `runtime-probed` | Seed-1 dispatcher run via `createRun({seed:'1'})` + `createSession` + `invokeTool`. |

## Source anchors

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `runner/phase-controller.ts#criticalAlertIds` | yes | yes | `phase-advance.ts:302,344` |
| `runner/phase-controller.ts#parseSleepRequest` | yes | yes | `dispatcher.ts:1692` |
| `runner/phase-advance.ts#advanceSleepDays` | yes | yes | `dispatcher.ts:1695` |
| `engine/realism/zone-observation.ts#criticalWakeAlerts` | yes | yes | `phase-controller.ts`, `phase-advance.ts`, `registry/clock.ts` |
| `engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts` | yes | yes | `phase-advance.ts`, `registry/clock.ts` |
| `engine/realism/zone-observation.ts#quietDayHint` | yes | yes | `registry/clock.ts:101`, `dispatcher.ts:1715` |
| `engine/observe.ts#buildObservation` | yes | yes | dispatcher / prompt |
| `tools/input-schema-fallbacks.ts` | yes | yes | validation boundary + schema generation |

## lat.md references verified

- `lat.md/runner-internals.md#Phase control and reflection`
- `lat.md/simulation.md#Sleep and multi-day advance`
- `lat.md/engine-support.md#Zones and spatial readers`

## Fixed-seed (`--seed 1`) probes

Probe scripts and full JSON outputs were written to `/tmp/pw_probes/` (outside this report folder). Key observed results:

| Probe | Result |
|---|---|
| `p01-exposure.ts` | `end_phase` registered + provider-visible + has `inputSchema`; `wake_in_days=31` and bad `interrupt` → `VALIDATION_ERROR`; `wake_in_days=1` returns a `sleep` advisory but only advances one phase (`morning→afternoon`, 1 tick, no `simulatedDays`); `get_observation` has no quiet-ish key. |
| `p02-wake-alerts.ts` | Critical zone (`ZONE_STRESS_ALERT`), critical pen (`PEN_HEALTH_ALERT`) and `WITHDRAWAL_ACTIVE` all appear in `criticalAlertIds` and wake; warn variants return empty and do not wake. `get_zone_alerts` and `get_observation` expose the alert with `severity: critical`, `nativeSeverity: critical`, `enablingTool: scout_field`. |
| `p03-quiet-hint.ts` | quiet=true; warnZone=false; nearObligation=false; farObligation=true; nearScheduled=false; openWorkOrder=false; doneWorkOrder=true; morning `end_phase` emits `quiet_day_hint` only on the quiet state. |
| `p04-sleep.ts` | Real `manage_livestock treat` (withdrawalTicks 4) → critical sleep wakes at `simulatedDays: 0` with `WITHDRAWAL_ACTIVE:H-001`; `interrupt: none` then sleeps 2 days (8 ticks) and clears the alert. Injected critical zone stress → `simulatedDays: 0`. Warn-only zone → `simulatedDays: 2` completed. Quiet → `simulatedDays: 2`, `reflectionsSkipped: 2`. Single-phase → no `sleep` block, 1 phase advanced. Stale flag: preQuiet=true / reportedQuietDay=true / postQuiet=false. |
| `p05-action.ts` | `scout_field`, `spray_field`, `manage_livestock` all registered/provider-visible; `scout_field` on bare seed-1 field → `NO_CROP`; zone alert guidance exposes registered `scout_field`. |
| `p06-observation-after-wake.ts` | After wake, `get_observation` morning shows `WITHDRAWAL_ACTIVE:H-001` severity critical with `enablingTool: manage_livestock`; observation has no quiet hint. |
| `p07-alert-hint-coherence.ts` | Seed-1 day-1 morning: `quietDayHint` true while observation has 18 alerts, incl. `high` `reserve:feed:H-001` and 11 `medium`. |
| `p08-single-phase-stressed.ts` | Single-phase on a critical state has no sleep block; `interrupt: none` on critical zone sleeps 2 days completed. |

## Year-scale limitation

A full 365-day live dispatcher year was **not** executed. Seed-1 measurement: a 2-day sleep plus setup takes ~15–18 s (≈8–10 s per simulated day), so a live year is roughly an hour of wall clock and is impractical in this environment. Year-scale evidence instead relies on the committed scripted-year reference (`docs/reference/scripted-year-baseline.json`, seeds 1–3, `days: 365`, seed-1 `finalHash` `362bcd64…8c8b`). That artifact proves deterministic 365-day simulation but does not exercise `end_phase { wake_in_days }`, because the scripted drivers never call the sleep path. All wake/quiet claims above are therefore backed by short seed-1 probes plus source verification, and the residual year-scale risk is recorded in [08-evidence-and-settlement.md](08-evidence-and-settlement.md).

## Summary

- Anchors checked: 8; missing: 0; zero-caller: 0.
- Probes run: 8, all `--seed 1`; no provider/model calls.
- Findings: 7 (1 High, 3 Medium, 3 Low).


## Post-fix verification (2026-12-31)

All seven findings were re-checked against the current tree after the fixes. The original audit probe scripts under `/tmp/pw_probes/` no longer existed on this machine, so fresh single-seed probes were written outside the repo (`/tmp/pw_probe_impl.ts`, `/tmp/pw_probe_f3.ts`, `/tmp/pw_probe_time.ts`, `/tmp/pw_probe_schema.ts`, `/tmp/pw_probe_schema2.ts`).

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/runner/phase-wake-farmer-fixes.test.ts` | **pass** — 6 tests, 25 expect() calls (44s). Covers F1, F2, F3, F4, F5, F7. |
| `bun test tests/unit/engine/enh-slice-28.test.ts` | **pass** — 11 tests (3.9s). Quiet-day hint terminal states and wake predicate unchanged. |
| `bun test tests/unit/runner/phase-ownership.test.ts -t "end_phase wake_in_days sleep"` | **pass** — 3 tests (95s). Sleep advances, horizon clamp, dispatcher/direct parity. |
| `bun test --timeout 120000 tests/unit/runner/agent-i-observability.test.ts -t "quiet-day wake triggers"` | **pass** — 1 test (26s). Phase budgets updated to 10/10/10/0 and test timeout added. Without `--timeout` this test exceeds bun's 5s default on this machine (pre-existing machine speed, not a regression). |
| `bunx tsc --noEmit -p tsconfig.pw-farmer-check.json` | **pass** — exit 0 (scoped to the touched source and test files; temp config removed afterwards). |
| `bunx biome check <7 touched files>` | **pass** — 0 errors after formatting; 3 pre-existing shadowing warnings in `agent-i-observability.test.ts`. |
| `lat check` | **pre-existing errors only** (283 repo-wide, e.g. missing test specs); no error points at the edited `simulation.md` / `runner-internals.md` / `engine-support.md` paragraphs. |
| `/tmp/pw_probe_impl.ts` (seed 1) | `seed1 obs quietDayHint: null` (4 high alerts); `high blocks: true`, `medium passes: true`; `wake_in_days: 1` → `simulatedDays: 1`, day 2 morning; schema `wake_in_days: integer 1–30`, `interrupt: enum critical|none`. |
| `/tmp/pw_probe_f3.ts` (seed 1) | pre-sleep `quietDayHint` present with obligation due day 6; after 2-day sleep `sleep.quietDay = false`, `quiet_day_hint` absent, day 3 morning. |

### Observation after fixes

- `quietDayHint(state, alerts?)` rejects any `critical`/`high` observation alert and any warn-or-worse zone alert.
- `Observation.quietDayHint` is published by `buildObservation` and therefore by `get_observation`; `end_phase`'s morning result and the multi-day sleep result share the same source.
- `sleep.quietDay` and the refreshed morning `quiet_day_hint` are computed from `outcome.run.state`.
- `parseSleepRequest` accepts `wake_in_days` in `[1, 30]`; `wake_in_days: 1` simulates one full day.
- The dispatcher horizon guard uses `parseSleepRequest(args) === null`, so `wakeInDays` and `wake_in_days` clamp identically.
- The `end_phase` description matches the 10/10/10/0 phase budget and the schema declares `wake_in_days` as an integer 1–30 and `interrupt` as `critical|none`.
