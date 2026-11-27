# Stage 3 — Setup

**Question:** Do `manage_poultry` actions register/set_eggs/place/light/molt/status mutate persisted state through a live owner-only Night caller, distinct from unregistered flock egg accrual?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Exactly one provider-visible `manage_poultry` registration with complete action enum | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` lines 23–40 (`action` enum) | source-verified | Pass |
| `registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`, `layerProductionFactor`, `advanceLayerProgramNight` all exported | `src/farmbench/engine/poultry.ts` lines 106,149,199,269,334,368,446,477 | source-verified | Pass |
| Hatchery and layer Night passes have a live owner-only caller | `src/farmbench/engine/labor-system.ts` lines 694–695 call `advanceHatcheryNight` and `advanceLayerProgramNight` inside `runNightDomainPasses`; `createLaborSystem` at line 719 | source-verified | Pass |
| Timescales fit a 365-day horizon | `INCUBATION_DAYS = 21`, `PULLET_REARING_DAYS = 126`, `BROILER_GROWOUT_DAYS = 63`, `MOLT_RECOVERY_DAYS = 45` (`poultry.ts` lines 23–26) | source-verified arithmetic | Pass |
| Embryo → placement is observable with an enabling tool | `poultry.ts#poultryAlerts` lines 564–604 emits a message naming `manage_poultry action:set_eggs` and `action:place` | source-verified | Pass |
| Unregistered flocks keep legacy egg accrual | `poultryToolEntries` description line 31–32; `layerProductionFactor` only applies to registered cycles | source-verified | Pass |

## Trace

- **Public tool/actions:** `manage_poultry` action `register`, `set_eggs`, `place`, `light`, `molt`, `status`; closed schema with `anyOf` alternatives requiring `herdId`/`herd_id` (and `eggs` or `batchId` where relevant).
- **Handler:** `registry/poultry.ts` routes to `registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`, and a status reader.
- **Engine mutation:** cycle/batch records on `state.livestock`/poultry seam; egg count in incubator; light hours; molt stamp.
- **Night caller:** `createLaborSystem` → `runNightDomainPasses` → `advanceHatcheryNight`, `advanceLayerProgramNight` (26 Night passes in a fixed sequence).
- **Observation:** `poultryAlerts` publishes incubation/placement guidance; `buildObservation` surfaces it.
- **Ledger/NAV:** `MOLT_COST_CENTS` (2,500) and `HATCHING_EGG_COST_CENTS` (120/egg) are charged in their handlers; herd value flows to NAV via scoring.

## What works

This is the strongest stage of the poultry loop: the documented lifecycle has a single registration, a complete typed schema, real state mutation, and a live Night owner-only caller. The arithmetic (21-day hatch + 126-day pullet rearing, or 63-day broiler grow-out) fits comfortably inside 365 days, so no horizon impossibility blocks the strategy.

## What is broken or missing

Hatchery throughput is capped at `DEFAULT_INCUBATOR_CAPACITY_EGGS = 500` (`poultry.ts:31`) while a full broiler flock is 2,500 head, so one `set_eggs` call cannot supply a full flock; the engine publishes an alert telling the agent to call `set_eggs` per batch (`poultry.ts:602`). This is reachable but materially repetitive. Registered cycles and unregistered flocks accrue eggs by different code paths, so an agent that skips `register` gets legacy production without hatchery/light multipliers — a hidden branch that can mislead profitability reasoning.

## Fix

Allow `set_eggs` with `eggs > capacity` to schedule multiple sequential batches (bounded by `MAX_POULTRY_BATCHES = 12`) and report `batchesPlanned` in the result; keep the existing alert as a fallback. Publish a `registrationRequired` flag in `manage_poultry status` so an agent can tell which accrual path a herd uses.

## Regression scenarios

- **Positive:** `register` → `set_eggs eggs:500` twice → Night advances both batches → `place` creates chicks → broiler grow-out completes within 63 days and a `meat-chicken` lot can be minted.
- **Negative:** `set_eggs eggs:-1` or an unknown `herdId` returns `VALIDATION_ERROR`/`UNKNOWN_ID` with no incubator mutation.
