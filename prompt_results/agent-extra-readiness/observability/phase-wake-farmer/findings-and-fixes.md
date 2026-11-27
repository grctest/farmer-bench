# Findings and fixes — phase-wake farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` helper-level probes. No dispatcher sleep round was run.

## F1 (High) — Wake-worthy alerts name no enabling tool
`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 drops the `ZoneAlert.causeChain` into a message but emits no `enablingTool`/`requires`; the fan-in inference in `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2916–2927 has no `call <tool>` token to match. `--seed 1` realism probe: the two critical alerts that woke the run had `severity:'high'` and no tool field. The agent wakes for a cause it cannot act on from the observation.
**Fix:** add `requires`/`enablingTool` to `ZoneAlert` (`src/farmbench/engine/zone-observability.ts` lines 470–481) via a severity/type map, and propagate them in `zoneBriefingAlerts` (zone-observation.ts lines 37–47). Validate with `validateRegisteredToolReference` so a renamed tool cannot become a dead end.

## F2 (Low) — A warn-level withdrawal is wake-worthy despite the "critical only" framing
`src/farmbench/engine/zone-observability.ts#buildZoneAlerts` labels every `WITHDRAWAL_ACTIVE` as `'warn'` (lines 586 and 600), while `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` (line 63) and `#shouldWakeEarlyForAlerts` (line 81) treat any withdrawal as wake-worthy. The `--seed 1` probe showed a `warn` alert in `criticalAlertIds`. This matches the docs (`lat.md/engine-support.md#Zones and spatial readers` line 73: "or any WITHDRAWAL_ACTIVE"), so it is a clarity issue, not a behavioural bug.
**Fix:** either label withdrawal alerts `'critical'` when they block a sale (and keep the filter), or document explicitly in the tool description (`tools/registry/clock.ts` line 20) that wake mode `critical` also includes warn-level withdrawal alerts.

## F3 (Low) — Quiet hint key is omitted rather than explicitly false
`src/farmbench/tools/registry/clock.ts` lines 99–104 emits `quiet_day_hint` only when `quietDayHint(state) !== null`. An agent that reads `data.quiet_day_hint` as a boolean may treat `undefined` as "quiet". `src/farmbench/runner/dispatcher.ts` line 1541 does publish a boolean `quietDay`, so the information is available elsewhere.
**Fix:** publish `quiet_day_hint: hint` unconditionally (null when not quiet) in the `end_phase` data, or point the tool description at `quietDay` in the phase-completion envelope.

## What works (source-verified + probe)
- `criticalAlertIds` → `criticalWakeAlerts` → `buildZoneAlerts` chain is live in `phase-advance.ts` (lines 282/290/324/332).
- `shouldWakeEarlyForAlerts` is consulted by both the tool preview (`clock.ts` lines 71–78) and the actual wake path (`phase-advance.ts` lines 282/324).
- `interrupt:'none'` returns false; single-phase sleeps return `null` from `parseSleepRequest` and never consult alerts.
- `quietDayHint` is null with warn-or-worse zone alerts and with near-term obligations/scheduled items; non-null on the quiet `--seed 1` opening.
- No stale symbols found in the cited paths.
