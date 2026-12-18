# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none. Under the operator constraint (no tests, no season runs) this stage cites the persisted-artifact shape instead of a `--seed 1` probe.

**Contracts:** `lat.md/providers.md` ("multi-day sleep is reported as `simulatedDays`, not extra phases"), `lat.md/runner-internals.md#Turn transcripts`, `lat.md/scoring.md` (attempt manifests).

## What works

- The sleep settles real state: `advanceSleepDays` runs the ordinary phase cascade, each completed phase is committed through `commitSessionPhase` (dispatcher.ts -> phase-advance.ts 162-175), and the run resumes in the post-sleep state. It is not a cosmetic counter.
- The provider day result reports `simulatedDays` from the clock difference (`src/farmbench/providers/session.ts` 155-159, 683-719), and the season attempt recomputes and persists it (`src/farmbench/season/attempt.ts` 624-664).
- The attempt manifest's scored core includes `simulatedDays`, `providerDays`, `phasesCompleted` and `transcriptRounds` (`src/farmbench/season/manifests.ts` 30-73).
- A stuck clock cannot loop forever: the guard in `advanceSleepDays` throws after `wakeInDays * MAX_END_DAY_TRANSITIONS` (phase-advance.ts 328-330), and bankruptcy is checked each iteration.

## What is broken or missing

### F08 - Wake evidence is not durably recorded (Medium)

- `wakeReason`, `requestedDays`, `reflectionsSkipped` and `clampedToDays` exist only in the in-memory tool envelope built at `dispatcher.ts` 1665-1679. They are never written to a store, event or manifest.
- Transcript entries record only `tick`, `round`, `toolCalls` and `errorCode` (`src/farmbench/engine/observe.ts#TranscriptObservation` 2111-2116; `dispatcher-transcript.ts#recordTranscriptEntry` 101-115), not the tool result payload.
- The only persisted aggregate is `simulatedDays` (attempt.ts 624-664, manifests.ts 47). A completed 10-day sleep, ten 1-day sleeps and a wake on day 2 followed by more sleeping all look the same in the season artifacts. Operator telemetry exposes tool-call counts and error codes, not wake causes (`sessionOperatorTelemetry`, dispatcher.ts 611-663).
- Consequence: a fixed-seed 365-day year cannot be audited for *correct* waking from its artifacts; only the live conversation knows. The benchmark can score NAV but cannot verify the wake contract after the fact.

## Fixes

- Persist a bounded sleep record (requested days, simulated days, wake reason and alert ids/types, reflections skipped, horizon clamp) into the day log or the attempt manifest, and add it to the scored/provenance fields if it should be sealed.
- Record the wake reason in the transcript entry or a provider attempt event.
- Add a cheap deterministic dispatcher probe (no model): quiet start, inject a critical pen/withdrawal condition on day 2, request 5 days with `interrupt: critical`, assert `simulatedDays < 5` and the wake ids; repeat with `none` and assert 5. Given F01/F02, a zone-stress probe would currently fail and a withdrawal probe would wake immediately even on a clean farm.
