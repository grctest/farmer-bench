# Verification

## What was verified

- `get_observation` is registered in the observe domain with `phase: '*'` (`tools/registry/observe.ts:315-318`) and its handler projects `buildObservation` (`observe.ts:337`).
- `Observation` carries readiness (`observe.ts:2426-2429`), pendingInputs (`2048`), cashFlow (`2040`), domains (`1952`), opportunities (`1934`), notices (`2013`).
- `cachedObservation` is keyed by state identity plus a full options key and has a live caller (`providers/prompt.ts:518`).
- Readiness alternative fields have no producer: grep for `blockedCapabilities|alternatives` returns only declarations in `observe.ts:1241,1366,2446`.
- Pending-input definitions differ: `observe-views.ts:2906-2918` vs `observe.ts:295-298`.

## What was not verified

- No 365-day run, no dispatcher probe, no model provider. Runtime behaviour is **not re-probed**.
- Whether every optional slice appears over a full season (stage 8).
- Whether the pile-up of actionable notices exceeds 100 in a real season.

## rg queries used

- `MAX_OBSERVED_NOTICES|noticeCount|notices|readiness|careStatus|buildObservation|opportunities` in `src/farmbench/engine/observe.ts`
- `blockedCapabilities|alternatives` in `src/farmbench`
- `input_order|input_delivery|fuel_delivery` in `src/farmbench`
- `cachedObservation(` in `src`

## Evidence summary

Source-verified for registration, projection and caching. Three findings, all source-verified. No runtime evidence.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (per audit brief). The prompt's persona example uses `--seed 1`; neither seed was executed here.
