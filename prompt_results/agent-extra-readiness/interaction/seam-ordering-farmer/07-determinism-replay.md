# Stage 7 — Determinism replay

Persona step: fix a seed, replay the season, and check for ordering-sensitive drift.

## Source-verified determinism

- `src/farmbench/core/rng.ts#uniform` is stateless and addressed by seed, stream, day, phase and index; `RNG_STREAMS` isolates domains. `lat.md/simulation.md#Determinism` documents bit-identical replays.
- `src/farmbench/core/canonical.ts#canonicalHash` prefixes `farmbench-canonical-json-v1\0` and sorts keys by UTF-16 code units (`compareCodeUnits`), so hashes are stable across locales/processes.
- `src/farmbench/engine/tick.ts#validateSystemOrder` runs unconditionally; `assertSameSystemSet` compares names exactly, so no run can silently add/drop/reorder a system and still claim comparability.

## What the ordering seam means for replay

The stale-by-one-tick consumer read is *deterministic*: given the same seed and the same order, scheduler always sees `V_{T-1}`. Two replays with `--seed 1` will therefore hash identically. This is the trap in the lens: determinism passes while producer-before-consumer correctness fails. `lat.md/architecture.md#Rulesets and comparability` equates a fixed system order with comparability; comparability alone does not establish same-tick freshness.

## Runtime probe (fixed seed 1)

Probe imported `CANONICAL_SYSTEM_ORDER`, created `createRun({seed:'1'})`, drove three `end_phase` transitions and re-read `get_fields`/`get_observation`. All module-level symbols and observed transitions were stable. A full two-season 1460-tick hash comparison was **not run** in this audit; the determinism claim here is source-verified (stateless RNG + canonical hashing + unconditional order validation), not runtime-probed across full seasons.

## Fix

Keep determinism mechanisms intact. When applying the shared-helper fix, add a replay assertion over a short seeded window (e.g. 8 ticks) that compares canonical hashes across two fresh `createRun({seed:'1'})` runs; the hash should remain identical while the same-tick gate becomes correct.
