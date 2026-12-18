# Stage 8 — Evidence and settlement

**Question (section 3.8/4):** does information gathered through a visible info tool change a decision, not just post a notice? Is consistency between declaration and discovery an observable, settled artifact?

## What works (source-verified)

- `get_info_network` returns `informationNetworkSnapshot(state)` (observe.ts:1532), which publishes rumours, knowledge flags, sensors/subscriptions, per-field scouting counts, strip-trial progress, the marketing plan and forecast calibration (`src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`, described in `lat.md/tool-plumbing.md#Information economy`). This is a real state-derived readout an agent can act on, not a notice.
- `scout_field_visit` returns a persisted `ScoutingObservationState` with a `treatment` decision (`pestTreatmentDecision` at info-economy.ts:744) including `treat`, `economicThreshold`, `currentPressure`, `profileId`, and writes it to `info.scoutingHistory` and the field's `scoutingHistory`. So the tool changes state and produces a decision-relevant economic threshold. `lat.md/information-programs.md#Sensors and subscriptions` and `lat.md/tools.md#Observations` back this; the info slice is labelled `ADVISORY_PROJECTION_BASIS` with `settlementInput: false`, so it informs the next call rather than masquerading as a settlement input — which is the correct meaning of "does information change a decision".
- Envelope semantics are real: `code: 'OK'` → `status: 'ok'`, `ok: true` (`dispatcher.ts:1698`; `registry-types.ts#toolStatusForCode`), with `stateHash`/`navCents` so the agent can verify a commit. `lat.md/public-api.md#Tool envelopes` documents this contract.

## What is broken or missing

- **No committed phase/state discovery-parity artifact (F4).** `src/farmbench/validity/capabilities.ts#measureLiveToolBoundary` (line 309-320) compares `providerVisibleTools().map(name)` (declared) against `exportToolSchemas().map(name)` (exposed). But `exportToolSchemas` internally calls `providerVisibleTools()` (`registry.ts:1171`), so both sides are the same projection and `measureToolBoundary`'s `declaredToolsOnly` is effectively always true. The helper cannot detect a tool that is declared-but-not-exported for a real reason, and — critically — says nothing about whether the phase/state-available set (`availableToolsForState` / `availableTools(session)`) matches what is advertised in discovery or callable at dispatch. `lat.md/public-api.md#API surface` and `lat.md/tool-domains.md#Registry groups` describe these helpers as reachability checks, not authority, but no artifact closes the discovery↔dispatch loop.
- The only cross-surface comparison is `src/farmbench/runner/play.ts#playPromptParityReport` (line 301-344), called by `src/farmbench/cli/commands/play.ts:136-137` under `--parity`. It compares play's full `availableTools` list with the prompt's 200-name `Available tools:` line, so it would report divergence when >200 tools are available; but it is advisory (writes JSON, returns exit 0) and compares the *capped text slice* to the *uncapped list*, not the callable set to the declared set.
- Consequently the F1 seam (a listed info mutation that is uncallable at night) has no automated detector in the shipped evidence surface. The prior audit reached the same conclusion ("no committed discovery-parity artifact").

## How to fix

- Extend `measureLiveToolBoundary` (or add a sibling) to sample representative phases/states, call `availableToolsForState(state, phase)` and the text/native discovery projections, and assert equality with the set that `invokeToolCore` would admit (read-only + available + phase rules). Wire it into validity evidence with a non-passing result on divergence.
- Make `farmbench play --parity` fail closed (non-zero exit) on `parityHeld === false`, or separate "text-slice coverage" from "declared-vs-callable parity" so the two are not conflated.

**Live-caller chain:** `measureLiveToolBoundary` (`validity/capabilities.ts:309`) ← callers in `validity/evidence.ts:488` and `validity/production-verifiers.ts:113`-adjacent capability checks; `playPromptParityReport` (`runner/play.ts:301`) ← `cli/commands/play.ts:137` (`--parity`). Info tool state effect: `scout_field_visit` handler (`info-economy.ts:759-785`) → dispatcher commit (`dispatcher.ts:1618`).
