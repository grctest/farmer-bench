# Stage 6 — Day loop

## Documented contract

`lat.md/providers.md#Session loop` says `runProviderDay` iterates morning→afternoon→evening→night, takes `maxRoundsPerPhase` from `PHASE_WINDOWS` unless overridden, leaves the phase loop once the clock advances past the start day (running a pending reflection window first), reports multi-day sleep as `simulatedDays`, and shares one conversation within a session span (`conversationMode` = `per-day` for span 1, `span:<n>` otherwise).

## What works

- `src/farmbench/providers/session.ts#runProviderDay` builds `phaseQueue` from `remainingPhases(options.startPhase ?? current)`, breaks when the absolute day changes, queues the reflection window when `session.reflectionPhase` is set, and returns `simulatedDays = currentAbsoluteDay - startAbsoluteDay`.
- `src/farmbench/providers/conversation.ts#spanBucketFor` computes `floor((absoluteDay - startAbsoluteDay)/span)`; `conversationModeFor` returns `per-day` for span 1 else `span:<span>`.
- Probe (`/tmp/provider-probe.ts`, `ScriptedProvider` no-op day):
  - `normal`: `outcome:"completed"`, `failureClass:null`, `phases:["morning","afternoon","evening"]`, `reqs:40`, `simulatedDays:1`, `convMode:"per-day"`.
  - `span`: `spanBucketFor(0,0,1)=0`, `(0,1,1)=1`, `(0,0,7)=0`, `(0,7,7)=1`, `(0,30,30)=1`.
  - `convMode`: `["per-day","span:7","span:30"]`.

## Broken or missing

- No defect found in the day clock/phase/span mechanics.
- Info: night is non-interactive and is advanced by the evening cascade (documented in the unit tests), so `phasesCompleted` reports `morning/afternoon/evening` for a normal day.

## Fix

- None required.
