# 03 — Introductions

Stage 3: `predationIntroductionMultiplier`, disease introduction, and the `fox_raid` / `wildlife` / `livestock_disease` event flags.

## What exists and works

- **Hygiene → disease multiplier.** `predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts`) returns `1` for a herd without a predation seam, otherwise:
  `round((1 + max(0, 90 - bedding)/300 + pests*0.01 + uncollectedCarcasses*0.02) * DISPOSAL_METHODS[method].diseaseFactor, 3)`.
  Default registered herd (bedding 90, pests 4) = `1.04`; after 24 nights (bedding 40, pests 8) = `1.247` (probe P4).
- **Live wiring into the disease tick.** `advanceHerdForTick` passes `introductionMultiplier = min(2, predationIntroductionMultiplier(herd) * neighbourIntroductionMultiplier(...))` into `advanceHerdDisease` (`src/farmbench/engine/livestock-tick.ts` lines ~1155–1165). `advanceHerdDisease` applies it to the annual baseline (`0.02 * housingRisk * (0.5+density) * ... * max(1, introductionMultiplier)`) and converts to a daily hazard (`src/farmbench/engine/livestock-disease.ts`, lines ~318–330).
- **Disposal choice matters.** `DISPOSAL_METHODS` scales disease exposure: render `0.75`, compost `0.85`, bury `1.0`; `chooseDisposalMethod` stamps a dispose care task so the compounding clock stops.
- **`fox_raid` event flag is wired.** `createLivestockSystem` reads `isEventActive(state.events, 'fox_raid', ticks)` and passes `foxRaid` into `advanceHerdForTick`; `applyFoxRaid` removes `max(1, ceil(head * 0.03))` from **range** layers/broilers only, unless `herd.predatorProofed === true` (`src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid`). Confined herds are unaffected (probe P4: range 60→58, confined 60, proofed 60).
- **`wildlife` event flag is wired, narrowly.** `createLivestockSystem` reads `isEventActive(state.events, 'wildlife', ticks)` and `advanceHerdForTick` passes it to `productUnitsPerHead`, which applies a flat `0.9` multiplier to product units (`src/farmbench/engine/livestock-tick-helpers.ts` lines ~555–573). It does not add predation or disease losses.
- **`livestock_disease` event flag is wired.** `diseaseOutbreak` adds `CONFINED_OUTBREAK_MORTALITY_PER_DAY` to **confined** herds and raises `DISEASE_OUTBREAK` (`diseasePenalties`).

## What is broken or missing

1. **The introduction multiplier is not exposed to the agent.** Neither `get_observation` nor `manage_predation action=status` publishes `predationIntroductionMultiplier`. The agent can see bedding/pest counters, but not the derived exposure multiplier or the disease hazard it feeds.
   - **Fix:** add `introductionMultiplier` to the `manage_predation action=status` herd row and to the observation herd block (as an advisory projection).

2. **The disease effect is tiny and one-sided.** `advanceHerdDisease` clamps to `max(1, introductionMultiplier)` and applies it to a base annual risk of `0.02` (≈1.1%/yr for 60 layers). Unguarded hygiene (1.247×) shifts that to ≈1.4%/yr; clean hygiene (1.02×) cannot go below 1.0. The hygiene→disease promise is real but barely consequential.
   - **Fix:** raise the baseline disease hazard or apply the shed multiplier to within-herd prevalence/contact too, so a dirty barn is a visible risk driver rather than a rounding error.

3. **`fox_raid` uses a hidden constant, not the published housing matrix.** `applyFoxRaid` uses `FOX_RAID_TAKE_SHARE` (0.03) and a species/housing check; `HOUSING_GUIDE_MATRIX.predationTakeSharePerNight` is never read, so the `get_herd_guide` numbers (pasture 0.005, confinement 0) do not match behaviour.

4. **`predatorProofed` set on a housing entry is inert.** `create_housing` accepts `predatorProofed: true` and stores it on the `HousingState`, but `move_herd` never copies it to `herd.predatorProofed` (`src/farmbench/tools/registry/housing.ts#invokeMoveHerd` copies only `housing`/`shelterKind`). `applyFoxRaid` reads only `herd.predatorProofed`. Probe P4: housing record `predatorProofed: true`, herd after move has no `predatorProofed`.
   - **Fix:** copy `housing.predatorProofed` to the herd on move (and clear it when moving to a non-proofed housing), or make `applyFoxRaid` read the bound housing record.

5. **Event watch notice points at a read-only tool.** `stagedEventNotices` maps every `livestock` event to `get_herd_status` (`EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM.livestock` in `src/farmbench/engine/events.ts`), so a `fox_raid` / `wildlife` warning's `enablingTool` is a status read rather than `move_herd` / `manage_predation` / `manage_livestock action=microclimate`.
   - **Fix:** add per-event enabling hints (e.g. `fox_raid` → `move_herd` or `manage_livestock action=microclimate predatorProofed:true`).

## Evidence

- `source-verified`: `predationIntroductionMultiplier`, `advanceHerdForTick` introduction wiring, `advanceHerdDisease` `introductionMultiplier`, `applyFoxRaid`, `productUnitsPerHead`, `diseasePenalties`, `stagedEventNotices`.
- `runtime-probed`: P4 (introduction multiplier 1.04 → 1.247 over 24 nights; `fox_raid` head effects; housing `predatorProofed` not propagated).
