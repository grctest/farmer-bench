# Stage 6 — Round trip

This stage checks that an identical tool call at low fidelity mutates exactly the same canonical state as at high fidelity, and exposes where state identity nevertheless diverges.

## Passing result: session-only fidelity is state-neutral

Probe §4 used one clean `createRun({seed:'1'})` per level, attached fidelity only via `createSession(run, undefined, undefined, {observability: level})`, then made the identical calls `get_observation` → `end_phase` ×4:

| Level | `session.observability` | resulting `stateHash` |
|---|---|---|
| full | full | `e218760234e3…` |
| noisy | noisy | `e218760234e3…` |
| delayed | delayed | `e218760234e3…` |
| missing | missing | `e218760234e3…` |

Probe §6 repeated `end_phase` ×4 at `full/noisy/missing` and got identical result codes, data and state hashes. `applyObservability` is therefore state-neutral exactly where the docs claim: the prompt transform cannot reach mutation handlers.

## Failing result: the public CLI path stamps the level into state

Probe §3 ran `runDispatcherNoopYears('1', 1, {observability: level})` — the code behind `farmbench run --observability <level>`:

| Level | steps | `navCents` | terminal hash |
|---|---|---|---|
| full | 1460 | 21175513 | `8ef4a986bb34…` |
| noisy | 1460 | 21175513 | `882805c75eff…` |
| delayed | 1460 | 21175513 | `16a79148cb09…` |
| missing | 1460 | 21175513 | `125b56a93e0f…` |

Every level advanced the same number of ticks and settled the same NAV, yet the canonical state hash differs. The chain is `src/farmbench/cli/commands/run.ts:158-166` → `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:50-77` (builds `provenance` from the level at lines 60-70, then `applyRunProvenanceToState` at line 76) → `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-119` (writes `runConfig.observability`, `perturbationProfile` and `profileIds`). `src/farmbench/engine/facade.ts#stateHash:328` then hashes that seam. The helper's own comment at `run-provenance.ts:93-98` claims it changes "no … other farm field", which the hashes contradict (F1).

The CLI scripted driver shows the same split: `full` → `finalHash 25011b20…`, `noisy` → `889fc670…`, while `navCents 18909070` and `profitCents -7676930` are identical. Calling `runScriptedFarmYears('1',1,'dispatcher',undefined,{observability: level})` directly (no `transformState` provenance) gives one hash `d10cbf01…` at all levels (probe §7), isolating provenance stamping as the cause.

## Round-trip verdict

- **State mutation:** view-only. Identical calls mutate identical state when fidelity is attached only to the session.
- **State identity:** not view-only on the public driver path. Fidelity labels alter the hashed canonical state, which breaks the comparability promise in `lat.md/design-decisions#Hash order` and `lat.md/provenance-integrity#Canonical hashing`.

## Fix direction

Remove `observabilityLevel`/`perturbationProfile` from the hashed `FarmState.runConfig` seam; carry them on `FarmRun` metadata and the sealed manifest instead. Then assert `finalHash(full) === finalHash(noisy) === finalHash(delayed) === finalHash(missing)` for seed 1 in a fixed-seed regression test.
