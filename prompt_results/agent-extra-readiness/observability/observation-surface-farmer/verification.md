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

## Enhancement pass

- **Re-verified (source-verified)**: `get_observation` registration/`phase:'*'` and handler (`tools/registry/observe.ts:311-358`); readiness declarations with no producer (`engine/observe.ts:1241-1242,1366-1367,2446-2447`); existence of the helpers named in OS-01's fix; pending-input selectors (`engine/observe-views.ts:2906-2918` vs `engine/observe.ts:295-298`); `fuel_delivery` creation (`tools/registry/machinery-logistics.ts:1224`); cold-exposure concatenation and counts (`engine/observe.ts:3255-3258`); cache identity key, options key and FIFO (`engine/observe.ts:698-757`); `TranscriptObservation` fields (`:1515-1522`); live cache caller (`providers/prompt.ts:518`).
- **Corrected**: none. **Invalidated**: none. **Superseded**: OS-03 -> notice-cap NC-02. **New**: NEW-01 (cache key omits transcript `phase`/`promptFingerprint`).
- **Could not be verified**: 365-day appearance of every optional slice, real-season notice pile-up, runtime cache freshness. Runtime not re-probed.
- **Queries used**: `grep blockedCapabilities|alternatives` over `src/farmbench`; `grep fuel_delivery` over `src/farmbench`; `grep WORK_ORDER_OPERATIONS|operatorQualifiedForOperation|careDutyCoverage|CARE_TASK_SPECS|ownerStatusPayload` over `src/farmbench`; `grep cachedObservation(` over `src/farmbench`; `grep interface TranscriptObservation` over `engine/observe.ts`; reads of `tools/registry/observe.ts:300-369`, `engine/observe.ts:280-309,690-764,1230-1254,1358-1377,1515-1539,2438-2453,2499-2517`, `engine/observe-views.ts:2895-2929,3155-3187`.
- **Evidence-class summary**: source-verified for all re-checks and the new finding; 0 committed-artifact; 0 runtime-probed; runtime evidence remains absent.
