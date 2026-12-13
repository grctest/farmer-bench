# Stage 5 - Error reconstruction

Verdict: **broken** - not through `errorBand`, but through the published RNG
seed, which makes the noise draw recomputable and the value equation solvable
for concealed truth.

## What the stage promises

A published absolute error plus a known realized value must not solve for the
hidden truth; `value ± errorBand` must not recover it.

## The algebra

`src/farmbench/engine/info-network.ts#adviceObservation` (445-484):

```
value  = truth * (1 + bias) + noise * (1 - accuracy) * |truth|
rounded = round(value, 2)
```

For a positive truth (prices, scores) this inverts exactly when `noise` is known:

```
truth = rounded / (1 + bias + noise * (1 - accuracy))
```

so the entire concealment rests on `noise` being unknowable.

## Where `noise` comes from

`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (579-596):

```
noise = (uniform(seed, 'advice', day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0) * 2 - 1)
        * fidelityMultiplier * (1 + lagDays * 0.15)
```

- `uniform` is a stateless hash of its coordinates
  (`src/farmbench/core/rng.ts#uniform`, 96-120); `rngPhaseCoordinate` is
  `JSON.stringify([yearIndex, phase, entityType, entityId])` (107-120).
- Every coordinate is published to the agent: day/yearIndex/phase in the
  observation clock, source id in the response, `lagDays` at
  info-advice.ts:750-751, `fidelityMultiplier` as `observationFidelity` at
  info-advice.ts:772 (plus `marketSensorMultiplier` at 773).
- The seed is published: the run seed is stored on
  `runConfig.weatherSeed` (`src/farmbench/engine/facade.ts:217` ->
  `src/farmbench/engine/run-config.ts#publishWeatherSeed`, 401-405) and returned
  by `get_run_config` (`src/farmbench/tools/registry/foundation.ts:882-890`,
  1210-1211), a normal always-available tool (order 135, line 205).
- The tool context receives the same seed (`src/farmbench/runner/dispatcher.ts:630`).

Therefore an agent holding the source contract can recompute `u`, then `noise`,
then `truth`, with no access to canonical state.

The delayed signal reuses the same captured noise
(`src/farmbench/engine/market-advice.ts#PendingAdviceRequest`, 115-117, and
`advanceAdviceNight`, 384-389), so a delivered signal is reconstructible too.

## What still works

- `errorBand` itself is non-invertible: it is built from published accuracy,
  bias, fidelity and the already-published rounded value, bucketed to 0.25 and
  floored at `MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15 (info-network.ts:404,
  463-474). There is no realized-error field.
- `value ± errorBand` does not recover truth, and the band is explicitly not a
  guaranteed bound (info-network.ts:417-433).

## What is missing for an AI agent

- No run-private salt: the advice stream shares the published run seed.
- No documented secrecy assumption: `lat.md/information-programs.md#Advice and rumours`
  states the band "cannot algebraically recover hidden truth", which is true of
  the band but not of the value once the noise is recomputable.

Fix and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md)
AD-01.

Runtime: **not re-probed** (source-only audit).
