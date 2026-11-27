# Phase-wake farmer — readiness audit index

Scope: one narrow systems lens — **do multi-day sleep wakes fire only for configured critical zone/pen/withdrawal alerts, and is the morning `quiet_day_hint` honest?** The audit adopts a fixed-seed (`--seed 1`) tool-calling persona, requests multi-day sleeps through the public `end_phase` tool with `interrupt: critical|none`, injects a genuinely critical zone state to exercise the wake branch, and checks whether the wake can be resolved through a real tool. It does not audit broad profitability, home life, succession, or unrelated tech trees (per scope guardrails).

All observed results below were produced by running the repository through its public tool surface with the working Bun at `/workspace/.tools/bun` and a unique data dir (`FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-07/data`). **No live model provider was invoked.** Three probe scripts were written only to `/tmp/opencode/probe-observability-07/`; no file under `src/`, `tests/`, or `lat.md/` was modified. `src/farmbench/engine/observe.ts` was edited concurrently by another process during the audit; symbol anchors are authoritative and line numbers are noted as observed.

## Probe setup

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, final clock y0 d2 morning, hash `e4f7b0d0…` |
| CLI surface | `bun run farmbench --help` | No `sleep` subcommand; sleep is `end_phase` with `wake_in_days` / `interrupt` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash: 5be0f980…`, `navCents: 20052656` |
| Exposure + baseline sleep | `/tmp/.../explore.ts` (`createRun seed:1` → `findTool('end_phase')` → `invokeTool`) | `end_phase` is provider-visible, schema has `wake_in_days`, `wakeInDays`, `interrupt`, `reflect`; standard alerts `[]`; critical and none both `simulatedDays: 3`, `wakeReason: completed`; single-phase had no `sleep` field |
| Quiet-hint cross-check | `explore.ts` (state with `finance.cashCents = -1`) | `buildObservation` emits `cash_flow:payable_wall`, severity `high`; `quietDayHint` still returns the "Quiet day…" string |
| Critical zone wake | `/tmp/.../wake.ts` (realism seed 1, zone `pestLevel: 0.9`) | `critical_alert` wake at `simulatedDays: 0`, `alertIds: ['ZONE_STRESS_ALERT:F-001:Z-01']`; `interrupt:'none'` → 5 days, `completed`; warn zone (`0.5`) → no wake; quiet hint `null` for zone alerts |
| Critical withdrawal wake | `/tmp/.../withdrawal.ts` (seed 1, herd treatment → `WITHDRAWAL_ACTIVE:H-001`) | Alert severity `warn` but wake-worthy: critical → `simulatedDays: 0`, `wakeReason.critical_alert`, id `WITHDRAWAL_ACTIVE:H-001`; `none` → 4 days, `completed`; quiet hint `null`. Run against the mirror after the external edit (see below) |
| Resolution dead-end | `/tmp/.../resolve.ts`, `resolve2.ts`, `resolve3.ts` | `get_zone_alerts` surfaces the alert but names no enabling tool; spray attempts rejected (`VALIDATION_ERROR` / `UNKNOWN_ID`); alert persists after all attempts; no work orders created |
| Permanent wake lock | `/tmp/.../repeat.ts` | Three consecutive `interrupt:'critical'` sleeps each returned `simulatedDays: 0` with the same alert id; clock stayed y0 d1 |
| 365-day persona season | `/tmp/.../season.ts` (standard seed 1, 73 × `end_phase wake_in_days:5 interrupt:critical`) | 1460 ticks, `maxZoneAlerts: 0`, reasons `{"completed":73}`, `earlyWakes: 0` |
| Realism full-season sleep | same `season.ts` for `realism_v1` | Did not complete within 300 s (grid-real perf); no result was fabricated — bounded injection probes were used instead |

### Audit-environment notes

After the probes above completed, an external process edited `src/farmbench/engine/observe.ts` concurrently (the file grew from ~2208 to ~2314 lines), leaving a duplicate `activeEvents` declaration at observe.ts:1224 and :1348. A final `bun run farmbench smoke --seed 1` re-check therefore failed to parse with `error: "activeEvents" has already been declared`; the earlier smoke run (table row 1) passed on the parseable tree. Per the audit instructions, the tree was mirrored to `/tmp/opencode/probe-observability-07/mirror/src` and `src/` was never edited by this audit. The final withdrawal probe was run against that mirror with the duplicate declaration removed **in the mirror only** to restore parseability; all earlier probes ran directly against the live tree before the edit. `lat check` also reports `Check failed` and the lat graph tools return no sections in this environment (including for untouched sections such as `runner-internals#Phase control and reflection`), so that failure is environmental/pre-existing rather than caused by these docs — no `lat.md/` file was modified.

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — is `end_phase` registered, routed, and callable with sleep args from a fixed-seed run?
2. [Critical ids](02-critical-ids.md) — what `criticalAlertIds` actually marks wake-worthy.
3. [Zone wake alerts](03-zone-wake-alerts.md) — the critical zone / pen / withdrawal filter and where alerts originate.
4. [Wake decision](04-wake-decision.md) — is `shouldWakeEarlyForAlerts` consulted by the live sleep path?
5. [Interrupt modes](05-interrupt-modes.md) — `critical` vs `none` vs single-phase sleeps.
6. [Quiet hint](06-quiet-hint.md) — is `quiet_day_hint` null whenever a warn-or-worse alert exists?
7. [Action](07-action.md) — can the agent resolve a wake-worthy alert through a real tool?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a seed-1 year produce observable waking evidence?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `quietDayHint` ignores every non-zone warn/high alert; a seed-1 state with a `cash_flow:payable_wall` **high** alert still publishes `"Quiet day: …"`.
2. **High** — a critical `ZONE_STRESS_ALERT` cannot be cleared by any tool; three consecutive critical sleeps all wake at 0 days and the clock never advances (permanent wake lock).
3. **High** — the default `standard` seed-1 season yields `maxZoneAlerts: 0` and **zero** early wakes across 73 multi-day sleeps, so the documented wake guarantee is vacuous on the default benchmark path.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/runner-internals.md#Phase control and reflection`, `lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/tool-plumbing.md#System tool groups`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/runner-scripts.md#Emergency response playbooks` (explicitly scopes wake alerts to zone/pen truths), `lat.md/architecture.md#Run lifecycle`, `lat.md/cli-and-operations.md#Command surface`, `lat.md/agent-readiness.md#Extra audit prompt families`.
