# Stage 3 — Setup

## Intended behavior

`lat.md/livestock#Poultry lifecycle and hatchery`: `registerPoultryCycle` opts a layer or broiler herd in; `setIncubatorEggs` books fertile eggs; `advanceHatcheryNight` resolves a seeded hatch on the `hatchery` stream after the incubation window; `placeChicks` starts the rearing clock under the housing cap; `advanceLayerProgramNight` moves pullets to lay and recovers shell quality. The tool surface is `manage_poultry` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`).

## What works now

- All six advertised actions — `register`, `set_eggs`, `place`, `light`, `molt`, `status` — are present in the handler switch (`src/farmbench/tools/registry/poultry.ts:36-139`) and in the provider schema (CF-1 fixed).
- Registration is reachable: `manage_poultry({action:'register', herdId:'H-001'})` → `OK`; a second call returns `ALREADY_CONTAINED`; wrong species returns `WRONG_SPECIES` (`src/farmbench/engine/poultry.ts:98-119`).
- Hatchery resolves at Night with no agent rounds on an owner-only farm. Seed-1 probe: 200 eggs set on day 1 (`HATCHING_EGG_COST_CENTS = 120`, total 24,000¢), batch `BATCH-H-001-0-1-0` moved from `incubating` to `rearing` on day 22 with `hatched: 191`, and notice `NOTICE-HATCH-H-001-0-22` was emitted. The driver is `advanceHatcheryNight` (`poultry.ts:172-236`) using the dedicated `hatchery` stream (`src/farmbench/core/rng.ts:79`); it is bundled into `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-556`, calls at `:547-548`) and invoked in the owner-only branch at `:585-595` (CF-2 fixed).
- `place` is reachable and capped: a `rearing` batch with `hatched: 191` placed successfully, raising head to 191 and stamping `placementDay` and `shellQualityPct: 96` (`poultry.ts:239-288`). Housing is checked at `:258-270`.
- `light` accepts 8–18 h and `status` reports `layMultiplier` via `layerLayMultiplier` (`poultry.ts:291-322`, `:362-372`, `:108-133` in the tool).
- `assertPoultryState` validates the seam on every tick (`src/farmbench/engine/state/invariants-livestock.ts:227`, wired at `src/farmbench/engine/state/invariants.ts:73`).

## What is broken or missing now

- **CF-18 (NEW, HIGH): registration is a production trap.** `registerPoultryCycle` seeds `batches: []` (`poultry.ts:112-116`). `layerProductionFactor` returns `{layingHead: 0, multiplier: 0}` when no batch is in `laying` (`poultry.ts:375-386`), and the live tick applies that factor to every layer herd with a `poultryCycle` (`src/farmbench/engine/livestock-tick.ts:722-725`, `:824-833`). The opening 60-head mature flock therefore stops laying the instant the agent registers it. The only path to a `laying` batch is `advanceLayerProgramNight` transitioning a placed `rearing` batch after 126 days (`poultry.ts:403-417`), preceded by 21 days of incubation — a 147-day blackout. Seed-1 probe: 6 fed days gave 234.6 eggs unregistered vs 0 registered.
- `molt` is reachable only when a batch is already `laying` (`poultry.ts:335-336`), so it cannot be used during the blackout.

## Exact fixes

- In `registerPoultryCycle` (`src/farmbench/engine/poultry.ts:98-119`), when the herd has live mature layer head and no batches, seed a `laying` batch from that head (with `photoperiodHours: 14`, `shellQualityPct: 96`, `birdCount: herd.head`) instead of `batches: []`.
- Alternatively, in `layerProductionFactor` (`:375-386`), fall back to full output for a layer herd whose cycle has no batches, and only apply the zero case once a batch exists and is not yet laying.
- Add a regression: register the opening `H-001` herd, feed/water for 6 days, assert `productUnits > 0` and approximately equal to the unregistered control.
