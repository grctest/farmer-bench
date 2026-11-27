# Stream isolation

Random draws are addressed by seed, stream name, day/phase coordinate and index; no cross-domain bleed was found.

- **S** `src/farmbench/core/rng.ts#RNG_STREAMS` publishes independent stream names; `uniform`, `bernoulli` and `rngPhaseCoordinate` key draws by `(seed, stream, day, coordinate, index)`. `lat.md/simulation.md#Determinism` documents the contract.
- **R** the exported stream table has 80 entries, beginning `weather, events, markets, agronomy.pest, agronomy.soil_test, agronomy.yield_noise, livestock, dairy`; `uniform('1','weather',1,'Morning',0) = 0.15094962153158265` while `uniform('1','markets',1,'Morning',0) = 0.8681157630454662` — separate stream namespaces for the same seed/day/index.
- **S** weather draw repetition does not advance the markets stream: stream state is not stored in the seed, so any number of weather draws leaves `uniform('1','markets',…)` unchanged (no mutable RNG cursor exists in `core/rng.ts`).
- **R** a 500-draw perturbation comparison was not re-executed in this pass; the isolation claim rests on the stateless API plus the direct two-stream probe above.

Verdict: stream isolation holds; no cross-domain perturbation mechanism exists in the current API.
