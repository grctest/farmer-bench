# Invariant 1 — Stream isolation

**Verdict: GUARDED.** Each stochastic domain is addressed by `seed / stream / day / phase / index` with no mutable RNG state, so consuming draws in one domain cannot perturb another.

## Intent (docs)

- `lat.md/simulation.md#Determinism` — draws addressed by seed, stream, day, phase and index so changing one domain never perturbs another; canonical hashing keeps identity stable across locales/processes.
- `lat.md/design-decisions.md#Determinism first` — every stochastic path is seed-addressed; wall-clock time excluded.
- `lat.md/core-primitives.md#Random draws and canonical hashing` — distributions layered on the uniform stream.
- `lat.md/weather.md#Daily weather` / `lat.md/events-markets.md#Markets and prices` — weather and market paths are stream-addressed.
- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure` and `lat.md/crops.md#Precision imagery and decision support` — dedicated `wildlife` / `imagery` streams.
- `lat.md/testing.md#Determinism and parallelism` — `tests/unit/rng-isolation.test.ts` asserts stream independence.

## Reality (source)

- `src/farmbench/core/rng.ts:7-87` — `RNG_STREAMS` is a frozen 79-name tuple (probe counted `79`, includes `weather`, `markets`, `grid.soil`, `forage`, `imagery`, `owner.illness`).
- `src/farmbench/core/rng.ts#uniform` (`:97-105`) delegates to `drawUniform` (`:179-213`), which BLAKE2b-hashes length-framed parts: cached `prefixBytes(seed, stream)` (`:148-171`) + `day/phase/index` suffix. Output uses the high 53 digest bits (`:211-212`). No cursor or shared state.
- `src/farmbench/core/rng.ts#rngPhaseCoordinate` (`:108-121`) lets entity-addressed draws use a stable phase string; `src/farmbench/core/rng.ts:133-145` frames each part so values cannot collide across part boundaries.
- Distribution helpers build distinct sub-streams: `bernoulli` uses `${stream}/bernoulli` (`:276`), `poisson` `${stream}/poisson` (`:324`), `sampleNormal` `${stream}/${distribution}/{radius,angle}` (`:417-426`), `sampleGamma` reserves `${stream}/attempt/N` (`:477-500`), `beta` uses `${stream}/beta/alpha|beta` (`:379-388`).
- Cross-check: `lat.md/testing.md#Determinism and parallelism` → `tests/unit/rng-isolation.test.ts:28-49` performs the same "draw new streams, old stream unchanged" assertion.

## Runtime evidence (seed 1)

`probe-streams.ts`:

| Measurement | Value |
|---|---|
| `RNG_STREAMS.length` | `79` |
| `canonicalHash(dailyWeather('1',120))` before / after 500 `uniform('1','weather',…)` draws | `a75b540e45be8f9737b9a2c9812ac0ef9898b9ab10c1107009b344cbe9d2058a` / identical |
| `uniform('1','markets',120,'evening',0)` before / after weather draws | `0.20223805469665013` / identical |
| `canonicalHash(stepMarketPrices(createMarketState({corn:500}),'1',120,'evening',0))` before / after | `ba9d7587fe1692720a6d6d5316dc67bee99d6991bc64fb15ecaca840f11c6ccf` / identical |
| `uniform('1','weather',120,'morning',0) === uniform('1','markets',120,'morning',0)` | `false` (distinct streams) |

No divergence observed.

## Caveats / limits

- Isolation is proven at the **primitive** and pure-function level. It does not by itself prove that a higher-level system never reads the wrong stream; that is guarded by per-domain tests and code review.
- `realism_v1` grid draws add `grid.soil` / `grid.weather_noise` (registered but previously unwired per `tests/unit/rng-isolation.test.ts:7-11`); adding registered names does not change existing streams, but wiring them changes realism physics only.
- Cross-relevance: `agent-readiness-v2/forage-hay-enterprise-farmer/stage-1-orientation.md:15` confirms `forage` / `forage.spoilage` isolation; `agent-readiness-v2/integrated-two-enterprise-farmer/stage-7-profit-and-invariants.md:16` confirms canonical order + seed-addressed streams for two-domain runs.

## Proposed fixes

None required for this invariant. Optional hardening: add a metamorphic relation asserting "consuming N draws on any registered stream leaves `uniform(seed, 'markets', …)` unchanged" (currently only unit-tested).
