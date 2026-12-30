# 01 — Orientation

Stage: does the public observation surface the ancillary cap, remaining dominance headroom, and strike status before the agent acts?

## Contract

`lat.md/enterprise-economics.md#Ancillary income` makes the phase and season caps part of the public ancillary contract, and `lat.md/error-model.md` makes rejections distinguishable from successes. The observation builder is `src/farmbench/engine/observe.ts#buildObservation`; the sales slices are assembled by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, and per-round strike telemetry is attached to `get_observation` by `src/farmbench/tools/tool-codes.ts#withObservationRounds`.

## What works

- `record_ancillary_income`, `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `get_profit_levers` and `get_owner_status` are all advertised in the morning tool list (`source-verified`: `src/farmbench/tools/registry.ts#availableToolsForState`; `runtime-probed`).
- `get_profit_levers` lists the `custom_work` lever pointing at `record_ancillary_income` (`runtime-probed`, seed 1: 42 levers including `custom_work`).
- `get_observation` attaches `rounds` and `phaseLocks`. After one `NO_OFFER` rejection, a seed-1 probe returned `phaseLocks: [{tool: 'record_ancillary_income', failureCount: 1, clearingPhase: 'afternoon', expectedRecoveryTick: 1}]` (`runtime-probed`; wiring at `src/farmbench/runner/dispatcher.ts` `withObservationRounds` call and `src/farmbench/tools/tool-codes.ts#withObservationRounds`).
- After a capped call, the state carries an `ANCILLARY_DOMINANCE` notice in `state.notices` (`runtime-probed`; code at `src/farmbench/engine/finance-system.ts#ANCILLARY_DOMINANCE_NOTICE_CODE`).

## What is broken or missing

1. **No ancillary offers or cap headroom in the default observation.** On a fresh seed-1 run, `buildObservation(...).sales` contains `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` — and no `customHire` key at all (`runtime-probed`). The cause is a split offer authority: `observe-views.ts` builds `slices.customHire` from `src/farmbench/engine/finance.ts#publishedCustomWorkOffers`, which reads only `custom_offer:` entries on `programsState.applications`, while the neighbour offers returned by `quote_custom_job` come from `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`. The observation therefore reports "no custom hire" while `quote_custom_job` returns 3 offers.
2. **Even when an offer is posted, only a misnamed season remainder is shown.** With a posted `custom_offer:` entry, `sales.customHire` appears but its `capCents` is `null` until the first ancillary call (because `extendedSystems.ancillary` is absent), and after a call it is the remaining *season* cap (`3994000`), not a cap or phase headroom (`runtime-probed`). The phase cap (`6000/9000/4500`) and the remaining phase headroom are never exposed before a call.
3. **Strike status only exists after a failure.** `phaseLocks` does not show a clean tool; an agent learns it is near a lock only after its first rejection, and only if it calls `get_observation`. The raw `buildObservation` projection has no strike field.

## Fix

- In `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, build `slices.customHire` from `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (or have one offer enumerator that both callers share), and always emit an ancillary block, for example:
  `{ phase, phaseCapCents, recordedThisPhaseCents, remainingPhaseCapCents, seasonIncomeCents, seasonCapCents, remainingSeasonCapCents, dominance: 'ok' | 'capped' | 'blocked' }` — sourced from `extendedSystems.ancillary` and `phaseAncillaryCapCents`.
- Rename `customHire.capCents` to `remainingSeasonCapCents` and return the cap separately.
- Keep the `phaseLocks` telemetry on `get_observation`; consider mirroring it into `buildObservation` so prompt-level observations carry strike state too.

## Evidence

- `runtime-probed`: seed-1 fresh observation — `sales` keys `saleableLots, gradeDiscountLadder, assetSales, elevator`; `sales.customHire` absent; `quote_custom_job` returned 3 neighbour offers at the same state.
- `runtime-probed`: posted-offer probe — `customHire.capCents` `null` before the first ancillary call, `3994000` after.
- `source-verified`: `observe-views.ts` import of `publishedCustomWorkOffers` from `./finance.ts`; `finance.ts#publishedCustomWorkOffers` filters `custom_offer:` only; `custom-job-market.ts#publishedCustomJobOffers` also publishes neighbour offers.
