# Stage 1 — Orientation

## Scope

Does the batch readout expose readiness, night temperature and the planting window before hand-off?

## What works

- After a nursery/greenhouse batch is raised, `get_observation` publishes a `transplants` card `obs.transplants` from `src/farmbench/engine/observe-views.ts` (`transplantView`). `probe-orientation.seed1.out` records:
  - `batchCount`, `readyBatches`, card-level `nightMinC` and `weatherFactor`;
  - per batch: `readyNow`, `daysToReady`, `windowDaysRemaining`, `readyDay`/`readyThroughDay`, `healthPct`, `nightMinC`, `nightWeatherFactor`, `expectedEstablishmentPct`, `frostGated`/`frostRequiresOverride`/`frostFailedStandRisk`, and a 7-entry `windowForecast` (6-day horizon + today).
- The card is present before readiness (day 1: `daysToReady: 21`, `windowDaysRemaining: 31`) and after the batch becomes inspectable as ready (`readyNow: true`, `windowDaysRemaining: 10`, 7 forecast nights).
- The forecast uses the same `transplantEstablishmentPreview` helper that `useTransplantBatch` uses (documented in `src/farmbench/engine/transplants.ts`), and `transplantNightForecast` returns the bounded night-by-night list (`lat.md/crops.md#Greenhouse climate and IPM`).
- `raise_transplants` charges real cash (`20,000` dry-bean cells cost `160,000` cents) and creates the persisted batch; `build_protected_structure` charged `6,000,000` cents on the opening field.

## What is broken or missing

- **Misleading basis label.** The card's `establishmentBasis` string says "seeded night minimum times batch health; an estimate, never a settlement input", but `useTransplantBatch` calls the same `transplantEstablishmentPreview` to set the persisted field factor. The preview *is* the settlement input, so the label understates its authority (`observe-views.ts#transplantView`).
- **Preview and settlement ignore the live climate and field microclimate.** The preview resolves through `weatherForRunDay({seed, day, yearIndex})` with no `state.climate` or `climateCatalog`. On seed 1 the persisted year-0 regime is `neutral` while the seed draw is `drought`; the two resolvers disagree on 18 of 365 days, and the preview disagrees with `weatherForField` (field microclimate) on 19 of 365 days. Details in [02-weather-factor.md](02-weather-factor.md).
- **No nursery view before the first batch.** `obs.transplants` is `undefined` on a fresh farm; the agent must know it only appears after `raise_transplants`. Minor discoverability gap.
- **The card exposes no per-night frost buffer for the destination field.** `frostBasis` says the protected destination field adds its own frost buffer at hand-off, but the card's forecast nights are unadjusted regional values.
- **No cultivation-cost/acreage guidance.** The card shows `cells` and cost only indirectly; it does not show the field target population, so the agent cannot see that a 20,000-cell batch covers <1% of a 40-acre dry-bean field.

## Evidence

- `probes/probe-orientation.seed1.out` (seed 1): card present after raise; `nightMinC: -1.3`, `weatherFactor: 0.9`, `expectedEstablishmentPct: 90`, 7-night `windowForecast`, frost gate and failed-stand risk.
- Source: `src/farmbench/engine/transplants.ts` (`raiseTransplants`, `transplantEstablishmentPreview`, `transplantNightForecast`, `TRANSPLANT_CROPS`), `src/farmbench/engine/observe-views.ts` (`transplantView`), `src/farmbench/tools/registry/crop-animal-expansion.ts` (`raise_transplants`).

## Fixes

1. Thread `state.climate`, `state.climateCatalog` and the field profile into `transplantEstablishmentPreview` and `transplantNightForecast`, and resolve one `weatherForField` value shared by the card, the frost gate and the hand-off.
2. Change the `establishmentBasis` label to state that the same helper is banked at hand-off, or split an advisory estimate from the settling factor explicitly.
3. Publish the destination field's satellite population target in the card so the agent can size cells before raising.
4. Publish an empty-state nursery card when no batches exist.
