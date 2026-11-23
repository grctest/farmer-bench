# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence of correct waking, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` fixes 1460 ticks per year; `lat.md/cli-and-operations.md#Command surface` says CLI runs and dispatcher runs share services; `lat.md/runner-scripts.md#Scripted farm driver` publishes a fixed-seed 365-day reference as reproducibility evidence. `lat.md/agent-readiness.md#Extra audit prompt families` says this observability prompt family is not yet run.

## What works

- The public CLI produces a deterministic fixed-seed year: `bun run farmbench run --seed 1` → `steps: 1460`, `finalHash: 5be0f980…`, `navCents: 20052656`. `bun run farmbench smoke --seed 1` passes the clock/CLI plumbing.
- A persona driving `end_phase` with `wake_in_days: 5, interrupt: 'critical'` completes exactly one year: `season.ts` recorded 73 sleeps, `ticks: 1460`, final clock `yearIndex: 1, day: 1, ticks: 1460`. Every phase commits through the normal cascade (`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210-252`), so sleep leaves a full transcript/snapshot trail when persistence is configured.
- Evidence is observable when a real critical alert exists: the injected zone probe produced `wakeReason: {reason:'critical_alert', alertIds:[...]}` and `wakeTriggers` in the tool envelope — i.e. the mechanic is not cosmetic in principle.

## What is broken or missing for an AI agent

- **Zero waking evidence in the default seed-1 season.** The persona run recorded `maxZoneAlerts: 0`, `reasons: {"completed":73}`, `earlyWakes: 0`. Because `criticalAlertIds` is permanently empty on `standard` (stages 2-3), no transcript, manifest, or CLI output can demonstrate the guarantee on the default benchmark path. `bun run farmbench run --seed 1` is a no-op driver and does not request sleeps at all, so it produces no wake evidence either.
- The realism full-season sleep probe did not finish within 300 s (per-tick grid truth), so even opting into realism does not practically yield a cheap 365-day wake-evidence artifact with this harness; no result was fabricated for it.
- The wake outcome is only in the `end_phase` tool envelope; `buildObservation` has no `lastWake`/`wakeReason` field and there is no dedicated wake tool/command, so an agent that misses the envelope cannot later audit why a day was skipped. The stale `phase`/`day`/`quiet_day_hint` in that envelope (finding F4) further weakens the evidence.

## Fix

1. Add a small seeded fixture (or `prepare_wake_probe` tool in a test harness) that produces a natural critical zone/pen alert on a fixed seed, and assert in a regression probe that a 365-day `interrupt:'critical'` season records ≥1 `wakeReason: critical_alert` with the resolved alert id.
2. Persist a bounded `lastWake` record on observation/session state (`reason`, `alertIds`, `requestedDays`, `simulatedDays`) so wake evidence survives beyond the single tool result.
3. Re-project `phase`, `day`, and `quietDay` from the post-sleep state before returning the envelope so the evidence describes the morning the agent wakes into.

## Evidence citations

`src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359`, `#advanceInteractivePhase:210-252`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1391-1419`; `src/farmbench/engine/facade.ts#endPhase`; probes `season.ts` (`SEASON standard sleeps=73 ticks=1460 maxZoneAlerts=0 reasons={"completed":73} earlyWakes=0`), `explore.ts` (`SLEEP_critical … wakeReason:completed`), CLI `run --seed 1` output.
