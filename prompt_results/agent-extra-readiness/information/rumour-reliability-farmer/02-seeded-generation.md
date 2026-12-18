# Stage 2 — Seeded generation

**Question:** does `seededBriefingRumours` produce deterministic, non-empty rumours under a fixed `--seed 1`?

**Docs:** `lat.md/information-programs.md#Advice and rumours` (line 15: deterministic seeded rumours, grounded price claim, never mutates the farm), `lat.md/simulation.md#Determinism` (stateless seed-addressed draws), `lat.md/core-primitives.md#Random draws and canonical hashing`.

## What works (source-verified / static-inference)

- `src/farmbench/engine/info-network.ts#seededBriefingRumours` (lines 346–393) maps the closed `BRIEFING_RUMOUR_TAGS` list (lines 331–339): `price, local_yield, elevator_queue, contractor_availability, land_equipment_sale, programme_deadline, weather_claim`. The result is therefore **always exactly seven rows** for any seed/day — non-empty is structural, not probabilistic.
- All draws ride the isolated `'advice'` stream via `src/farmbench/core/rng.ts#uniform` (`RNG_STREAMS` includes `'advice'` at line 22; `uniform` is stateless at lines 99–107, framing seed+stream+day+phase+index through blake2b). The key `rumour:${yearIndex}:${tag}` and `:claimlag` / `:price:subject` / `:price:truth` / `:price:false` coordinates are fixed strings, so `--seed 1` reproduces identical rows on every run (static-inference; no runtime probe was run per operator instruction).
- `claimDay` defaults to `max(0, observedDay - (1 + floor(draw*4)))` (lines 354–369), giving a 1–4 day lag; `stale` is `observedDay - claimDay > 2` (rumour.ts#rumourItem line 256). The seeded price claim (`#seededPriceRumourClaim`, lines 261–324) needs at least two recorded closes at or before `claimDay`; otherwise the item has no `claim` but still exists. It never calls any state writer — `RumourItem.stateChange` is literally `false` (line 213).
- The generator's only live caller is `src/farmbench/tools/registry/observe.ts#get_observation` line 351; the dashboard reaches the same function through `info-network.ts#townBoardRumours` (line 761 → `src/_elysia/app/src/sessions/observation.ts` line 3790). Live caller chain: `get_observation.invoke` → `seededBriefingRumours(seed, year, day, undefined, market)` → 7 `RumourItem`s in `data.rumours`.

## What is broken or missing for an AI agent

- Determinism and non-emptiness are fine, but they prove only that *text appears*. No caller consumes the generated claim to change a decision (see stages 3, 6–8).
- `seededBriefingRumours` always calls `rumourItem(...)` without a `sourceTag` (line 370–375), so every one of the seven rows uses the default `neighbour_coffee` (`rumourItem` default parameter, line 237). The "multiple speakers disagree" case the persona expects is unreachable through the live path; it exists only if a caller passes an explicit `sourceTag`.
- The rows are regenerated from the clock on every call and keyed by day (`townBoardRumours` id `rumour:${year}:${day}:${tag}`, line 774); nothing persists a rumour so an agent can review the same claim on a later day and compare it to the realized outcome.

## Fix

1. Pass a per-tag `sourceTag` from `BRIEFING_RUMOUR_TAGS` (extend the tag list to include a source id, or add a `RUMOUR_TAG_SOURCES` table) so the town board can genuinely show multiple speakers.
2. Persist a bounded `rumourHistory` seam keyed by `rumour:${year}:${day}:${tag}` when the briefing is first projected, so a claim can be reviewed after its `claimDay` and scored against the recorded close.
3. Keep the generator pure (do not mutate farm state) — the state-change should instead be added at an explicit decision consumer, not here.

**Evidence labels:** source-verified for symbols/line ranges; deterministic-but-unprobed inference from `core/rng.ts#uniform` is labelled static-inference. No `--seed 1` dispatcher probe was executed.
