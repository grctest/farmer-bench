# 03 — Noisy sightings

**Intent.** `lat.md/precision-agronomy.md#Vertebrate pests:47` and `#Seeded pressure:53`: `wildlifeObservation` and `recordWildlifeObservation` keep "bounded noisy sightings that never publish hidden truth"; `lat.md/information-programs.md#Sensors and subscriptions` prices fidelity upgrades through sensors/subscriptions.

**Trace.** `src/farmbench/engine/wildlife.ts#wildlifeObservation:187-216` calls `wildlifePressure` for `truth`, then adds `noise = (raw - 0.5) * 0.5 * clampedNoise` with `clampedNoise` clamped to `[0.5, 2]`, clamps the result to `[0,1]` and rounds to 2 decimals. Truth is never returned. `src/farmbench/tools/registry/wildlife.ts#scout_wildlife:41-61` reads `noiseMultiplier` from caller args, clamps it, charges `scoutingCostCents`, and stores the values via `recordWildlifeObservation`.

**Observed (`probes/probe-main.ts`, `probes/probe-noise.ts`, seed 1 day 97).** Hidden `{deer 0.34, goose 0.14, crow 0.07, vole 0.02}` → published `{deer 0.23, goose 0.27, crow 0.23, vole 0.26}` (`anyToolEqualsHidden: false`). Noise is bounded and the raw draw is absent — this part works. But:

- **Caller-controlled fidelity:** with `noiseMultiplier: 2` the same reading was `{deer 0.12, goose 0.41, crow 0.38, vole 0.5}`; with `0.5` it was `{deer 0.29, goose 0.21, crow 0.15, vole 0.14}` — markedly closer to truth — both at the same 2500¢ fee. Crop scouting tightens noise only through paid `scoutingSensorMultiplier`/`scoutingSubscriptionMultiplier` (`field-work.ts:543-558`), so this is a free fidelity bypass (F4).
- **No new samples:** two `scout_wildlife` calls on the same day return byte-identical values (`identical: true`) because the phase coordinate has no observation counter (F6).
- **Zero shortcut:** if all hidden pressures are 0, the function returns exact zeros with no noise (`wildlife.ts:194-196`), so a zero sighting proves "no hidden pressure" rather than being noisy (F6).
- **Staleness:** `get_wildlife_status` calls `observedWildlifePressure(field)` with no clock (`registry/wildlife.ts:159`), so `records.at(-1)` is reported indefinitely; 40 days after scouting the status still showed 0.27 while `freshWildlifeObservation` was `false` and `wildlifeAlerts` was empty (F5).

**Verdict.** Partly works. Noise is bounded and hidden truth omitted, but fidelity is free and caller-controlled, repeat scouting is not independent, zero readings are certain, and the status tool ignores freshness.

**Fix.** Derive noise from state-based sensors/subscriptions (charge for tightness), add an observation index to the noise phase coordinate, apply noise even in the all-zero case, and pass `state.clock` to `observedWildlifePressure` in `get_wildlife_status`.
