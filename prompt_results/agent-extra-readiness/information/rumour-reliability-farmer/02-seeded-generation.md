# Stage 2 — Seeded generation

## Question

Does `seededBriefingRumours` produce deterministic, non-empty rumours under fixed `--seed 1`, and are those rumours actually delivered to the agent?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` describes `seededBriefingRumours` as generating deterministic rumours. The helper's own doc comment (`src/farmbench/engine/info-network.ts:244-248`) says draws ride the `advice` RNG stream keyed by crop year, day and tag, and that rumours are observations, never state changes. `lat.md/core-primitives.md#Random draws and canonical hashing` is the stream-addressing contract behind that determinism.

## What works

- Non-empty and stable: `seededBriefingRumours('1', 0, 1)` returned exactly 7 items in the published `BRIEFING_RUMOUR_TAGS` order (`price`, `local_yield`, `elevator_queue`, `contractor_availability`, `land_equipment_sale`, `programme_deadline`, `weather_claim`); `tagsMatchPublished: true`, `count: 7`.
- Deterministic: two calls with seed `'1'`, year 0, day 1 produced byte-identical output (`deterministicSeed1: true`); seed `'2'` produced different output (`differsWithSeed2: true`). This confirms the seed addressing actually works, not just that a constant array is returned.
- Delivered: the live caller chain is `invokeTool` → `get_observation` handler (`src/farmbench/engine/observe.ts:266-270`) → `seededBriefingRumours`, with the seed supplied by the dispatcher at `src/farmbench/runner/dispatcher.ts#invokeToolCore:1314` (`seed: session.run.seed`). The probe's `get_observation` returned all 7 items.
- Each item carries staleness and an explicit no-mutation marker: `observedDay`, `claimDay`, `stale`, `stateChange: false` (`allStateChangeFalse: true`). A stale rumour is detectable by the agent rather than silently trusted.

## What is broken or missing for an AI agent

- **The briefing is generated per call, not stored.** `seededBriefingRumours` is invoked inside the observation handler, not on a phase tick or when the morning briefing is formed. A second `get_observation` call at the same clock returns the same values, but no run artifact records which rumour the agent actually saw, so the briefing is not part of replay or evidence (`infoNetwork.rumours` stays the number `0` — probe3).
- **Seed fallback in direct handler calls.** The handler uses `typeof context?.seed === 'string' ? context.seed : 'farmbench'` (`observe.ts:267`). Through the dispatcher the seed is real; any provider/test path that invokes the handler without context silently generates a `'farmbench'` briefing rather than the run seed, which would break the "briefing matches the run" expectation.
- **Staleness is computed from `claimDay` but both default to the observed day.** `seededBriefingRumours(seed, year, day, claimDay = observedDay)` defaults `claimDay` to `observedDay`, and the live caller passes only three arguments (`observe.ts:266-270`), so `observedDay - claimDay === 0` and `stale` is always `false` on the live path. The staleness signal the helper advertises is never exercised by a caller.

## Fix

1. Generate the briefing once per (seed, year, day) into the `infoNetwork` extension at the morning phase boundary and have `get_observation` read that stored record, so replay/evidence can reconstruct what the agent saw.
2. Require the seed from context (fail or use `session.run.seed` at the dispatcher seam) instead of defaulting to `'farmbench'` in the handler.
3. Pass a claim day derived from the tag (e.g. seeded lag from the advice stream) into `seededBriefingRumours` so `stale` is a live, varying signal; add a probe asserting a stale item appears under a fixed seed.

## Evidence citations

`src/farmbench/engine/info-network.ts#seededBriefingRumours:249`, `#BRIEFING_RUMOUR_TAGS:234`, `#rumourItem:203`; `src/farmbench/tools/registry/observe.ts:265-270`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1314`; probe `evidence/probe.out.json` (`generation`), `evidence/probe3.out.json`; `lat.md/information-programs.md#Advice and rumours`, `lat.md/core-primitives.md#Random draws and canonical hashing`.
