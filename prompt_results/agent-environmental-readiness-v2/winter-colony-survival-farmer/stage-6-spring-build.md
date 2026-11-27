# Stage 6 — Spring build

**Prompt requirement:** do surviving colonies drive honey flow and pollination contracts in spring?

## What works

- Survivors are simply the `state.apiary` entries retained by the day-365 winter draw (`src/farmbench/engine/bees.ts:1239-1243`), so the same entries drive all spring production. `springSurvivors` is published in observation (`observe-views.ts:1488-1490`).
- Honey flow requires an alive, queenright, unrented colony: `nectarFlow = inNectarSeason && queenStatus === 'queenright' && !rentedColonyIds.has(id) ? daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1-sitingHazard)/4 * waterFactor : 0` (`bees.ts:952-962`). Bloom is gated by `bloomBonusForField` over a 45-day cut-regrowth window and the calibrated wildflower calendar (`apiary-quality.ts:691-744`; `bees.ts:912-938`).
- `effectiveHives` weights population × health × placement factor (`bees.ts:570-585`), so weak overwintered colonies contribute less forage and pollination.
- Contracts accepted for the year are tracked with `colonyIds`, and `activePollinationContractColonyIds` reserves colonies on their window days (`bees.ts:538-555,730-734`); settlement pays per delivered colony (`bees.ts:1279-1380`).
- Crop pollination uses `pollinationFactor` with `requiredHivesPerAcre` and sensitivity per crop (`bees.ts:436-503`) and reaches crop yield via `agronomy.ts` (design: [[lat.md/livestock#Apiary]]). Split readiness `deriveSplitReady` requires a queenright, populous, fed, non-withdrawal colony (`bees.ts:211-219`) and is surfaced with an enabling alert (`bees.ts:694-702`).
- Honey harvest mints a graded, saleable lot (`tools/livestock/registry-apiary-harvest.ts`), and `manage_bees grade` derives grade from state (`registry-livestock-bees-actions.ts:1166-1205`).

## What is broken / missing for an AI agent

- `deriveSplitReady` requires `queenStatus === 'queenright'`, but the spring split tool creates a `queenless` daughter (`registry-livestock-bees-actions.ts:1001`), so every split requires a follow-up requeening purchase; no single "split with queen" action exists.
- A colony that survives winter at low health/population still occupies a slot in `effectiveHives` but contributes little; there is no explicit "spring build" helper projecting which survivors will be split-ready, so the agent must infer from observation.
- Pollination delivery in spring requires a field actually in `flowering` stage (`bees.ts:1294-1305`); an apiary-only run has no crop field, so pollination revenue is only reachable if the agent plants a target crop. The reference driver does not do this (stage 7).
- NAV adjustment for honey grade (`scoring.ts:343-349`) uses `honeyGrade` set by the tick from storage conditions (`bees.ts:1163-1165`), so a spring harvest that is later stored can be regraded downward by weather-driven storage climate; the agent has limited control (see smoke scenario).

## How to fix

1. Add a spring-build planning field to `ApiaryObservation` (e.g. `projectedEffectiveHives`, `splitCandidates`) derived from survivors' population/health, so the agent can plan splits and contracts before the nectar window.
2. Offer a split action that books a queen in the same call, or make `deriveSplitReady` publish the required `requeening` lot id.
3. Include a pollination-target field in the fixed-seed apiary driver so spring build is exercised end-to-end.
