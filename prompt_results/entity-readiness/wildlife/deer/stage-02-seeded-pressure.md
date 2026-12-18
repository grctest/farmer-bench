# Stage 2 — Seeded seasonal pressure (`deer`)

**Verdict: Fully functional** (source-verified; reproducibility is a source property, not a runtime probe).

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlife.ts#wildlifePressure(seed, clock, field)` exported and called by `wildlifeObservation`, `wildlifeFieldFactor`, `installWildlifeControl`, `get_wildlife_status` | source-verified | pass |
| Reachable | Dedicated RNG stream `'wildlife'` in `src/farmbench/core/rng.ts#RNG_STREAMS`; `uniform(seed, 'wildlife', clock.day, phase, index)` | source-verified | pass |
| Executed | `wildlife.ts:221-226` — `raw = uniform(...)`, `seasonal = max(0, 1 − |day − peakDay| / spreadDays)`, `values[id] = round(raw × seasonal × 100)/100` | source-verified | pass |
| Effective | No baseline term: a non-host crop yields `0`, and out-of-band days yield `0` (`wildlife.ts:217-226`); comment at `wildlife.ts:223-224` confirms the absence of a 0.25 baseline | source-verified | pass |
| Observable | `wildlife.ts#wildlifeObservation` adds bounded noise `clamp((raw−0.5)×0.5×noiseMultiplier, …)` with `noiseMultiplier ∈ [0.5, 2]`, keeps an all-zero draw exactly zero, and never returns the hidden `wildlifePressure` map | source-verified | pass |
| Repeatable | Draw address = `(seed, 'wildlife', clock.day, rngPhaseCoordinate(yearIndex,'wildlife','field',field.id), WILDLIFE_IDS index)`; no mutable RNG state (`core/rng.ts#uniform` is stateless hash draw) | source-verified | pass |

## Complete trace

- **Public tool/action & schema:** `scout_wildlife` (`registry/wildlife.ts:28-130`, order 91.1, `field_work`, phase `M/A/E`, generated schema with `fieldId`/`field_id` plus `noiseMultiplier`/`noise_multiplier` from `input-schema-fallbacks.ts:104`; `noiseMultiplier` is echoed in `ignoredArgs` because the handler fixes it at 1 — `registry/wildlife.ts:46,123-125`). `get_wildlife_status` (order 91.3) re-computes hidden pressure for its fallback path (see stage 6 / WLD-DEER-01).
- **Registration & availability predicate:** single spread at `registry.ts:155`; duplicate-name throw at `registry.ts:908-917`; no phase/domain prerequisite beyond `'M/A/E'` for `scout_wildlife`; `'*'` for the status read; provider-visible (not a placeholder); `field_work` is a dry-run domain, so both tools are wrapped by `withDryRunEntries`.
- **Handler:** `scout_wildlife.invoke` → `wildlifeObservation(field, state.clock, seed, 1)` → `recordWildlifeObservation(...)` (`registry/wildlife.ts:60-71`).
- **Engine mutation:** `recordWildlifeObservation` appends a bounded `WildlifeObservationRecord` (id `WS-*`) and creates the `field.wildlife` seam only when the noisy draw is non-zero (`wildlife.ts:771-826`). Scouting fee = `scoutingCostCents(acres) = 1500 + ceil(acres×25)` (`scouting.ts:20-38`), charged via a `crop_protection`/`cash` ledger pair (`registry/wildlife.ts:94-106`).
- **Scheduler/Night caller:** none — pressure is recomputed on demand from seed/clock/field; `agronomy.ts:1742` calls `wildlifeFieldFactor(field, context.completedClock, seed)` on each tick's field pass, which calls `wildlifePressure` again.
- **Persisted state & invariants:** the noisy per-species map is stored as `WildlifeObservationRecord.values`; `state/invariants-extra.ts:584-595` requires each value finite, `0 ≤ value ≤ 1`, and day 1..365. Hidden pressure is never persisted, only addressed by seed.
- **Observation/alert:** `wildlife.ts#wildlifeObservation` is the sole agent-facing sighting generator; `observe-alerts.ts:3931-3970` publishes it as `wildlifeObservation` with `basis: 'advisory-projection'`, `settlementInput: false`, `stale`/`confidencePct`; `wildlife.ts#wildlifeAlerts` raises pressure alerts.
- **Ledger/NAV settlement:** pressure itself posts nothing; the only money movement at this stage is the scouting fee. Damage settlement is stage 4.

For a fixed seed, `uniform` is a deterministic hash of `(seed, 'wildlife', day, phase, index)`; deer pressure is therefore reproducible by construction. This is **source-verified**, not `runtime-probed`. No defect recorded at this stage.
