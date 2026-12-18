# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that alert ordering and uniqueness hold, or is the mechanic cosmetic?

## Does an alert settle anything?

No. The merged alert list is a **perception surface**, not a settlement path:

- `buildObservation` only reads settled state (`src/farmbench/engine/observe.ts:4013`), and the alerts array is returned in `Observation` (`observe.ts:3432`).
- No alert handler posts to the ledger. Acting on an alert means calling the enabling tool, which settles through its own engine path (stage 7).
- The one engine-level consequence of a critical alert is sleep interruption, and that path does not read the merged list: `criticalWakeAlerts` recomputes `buildZoneAlerts` (`src/farmbench/engine/realism/zone-observation.ts:102-104`) and `phase-advance.ts:294,336` consults it.
- The prompt-level consequences are real: the alert slice drives which enabling tools are front-loaded in the 200-name text slice (`src/farmbench/providers/prompt.ts:330-343`) and which alerts survive the 25-row cap (`prompt.ts:710-747`).

So the mechanic is not cosmetic: it changes what the agent sees and which tools it can discover, and it can interrupt multi-day sleep. But it leaves no ledger footprint of its own.

## What is observable at runtime

- `get_observation` returns `alerts` in a dispatcher envelope carrying `stateHash`, `navCents`, `roundsUsed`/`roundsLeft` (`src/farmbench/runner/dispatcher.ts` `ToolEnvelope`; `lat.md/public-api.md#Tool envelopes`).
- The prompt window publishes `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`, `unobservableCriticalAlerts` and `trimmedSections` (`src/farmbench/providers/prompt.ts:917-951`).
- The transcript records tool name, tick, phase and round per call (`recordTranscriptEntry`, `src/farmbench/runner/dispatcher-transcript.ts:100-115`), and provider turns are persisted in the run store.
- The observation body itself is **not persisted**: phase commits store a `phase_resolution` payload (`src/farmbench/runner/phase-advance.ts:162-174`), not the observation, and transcript rows store calls, not results. A replay can reconstruct the state but not the exact alert view the agent saw without re-running the observation on the same state and seed.

## What the repo pins statically

| Evidence | Where | What it proves |
|---|---|---|
| priority order critical < high < medium < low < unknown | `tests/unit/engine/enh-slice-12.test.ts:261-275` | comparator table |
| duplicate id keeps highest severity | `tests/unit/engine/wave4-observation-fixes.test.ts:127-149` | merge semantics |
| duplicate event ids collapse in a real observation | `wave4-observation-fixes.test.ts:151-175` | end-to-end fan-in on one state |
| zone `critical` survives `zoneBriefingAlerts` with cause chain | `wave4-observation-fixes.test.ts:96-123` | no downgrade |
| critical/withdrawal wake alerts | `tests/unit/engine/enh-slice-28.test.ts:89-111` | sleep-interrupt inputs |
| prompt truncation keeps critical payload | `tests/unit/providers/p0-prompt-pipeline.test.ts` | prompt-side retention |

## What is missing

### F-09 (Medium) no fixed-seed artifact pins alert ordering or uniqueness over a season

The committed economic anchor `docs/reference/scripted-year-baseline.json` contains **zero** `"alerts"` entries (checked by search), and `scripts/check-reference-year.ts` verifies NAV, profit, harvested lots and terminal hashes, not alert content. The golden canary (`tests/golden/canary-hashes.ts`) pins state hashes for 24 ticks, not observations. There is therefore no reproducible, committed evidence that over a full year:

- the merged list stays severity-ordered,
- duplicate ids stay collapsed,
- a late-activated domain's critical alert actually appears,
- the dropped-alert counters behave.

The unit tests above pin the pieces, but nothing joins them across a 365-day run. Under the operator constraint this audit could not run a season to produce that evidence either.

**Fix:** extend `docs/reference/scripted-year-baseline.json` (or a companion artifact) with a bounded alert digest per phase — ordered `{id, severity}` pairs plus `alertsDropped`/`criticalAlertsDropped` from the prompt window — and check it in `scripts/check-reference-year.ts`. A cheaper alternative is a golden observation canary at fixed ticks with a committed alert id/severity list. Either way the digest must be regenerated only on a reviewed behavior change, like the existing reference year.

## Verdict

The alert fan-in is a **live, deterministic, agent-visible mechanic**, not a cosmetic notice: it is merged, deduped, severity-sorted and consumed by the prompt and sleep logic. Its *ordering and uniqueness guarantees* are implemented correctly for the common case, but the audit finds no end-to-end fixed-seed evidence that they hold across a season, and several producers can still make the list wrong or unbounded (F-01, F-05, F-06, F-07). With the exception of the sticky zone critical, the failures are in what the list contains, not in whether it reaches the agent.
