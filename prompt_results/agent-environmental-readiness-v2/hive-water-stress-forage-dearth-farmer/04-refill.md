# 04 — Refill

Does the water action restore the reserve once with a real cost, and can it be
repeated under a unique id? Evidence: `source-verified` and `runtime-probed`
(`probes/probe-refill.seed1.ts/.out`).

## Design intent

`lat.md/livestock.md#Apiary` names the apiary tool surface; the remediation
notes add `colonyWaterHaulCostCents`, `WATER_HAUL_CENTS_PER_L (2)` and the
idempotent `manage_bees action=water` path in
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`.

## What works

- **The action exists and is reachable** through the public dispatcher
  (`manage_bees`, action `water`, declared phase `M/A/E`).
- **It restores the reserve once.** Probe: colony at 0 L, `quantityL: 50`,
  `actionId: 'haul-1'` → `OK`, `newWaterL 50`, a `colony-water-haul:0:2:B-001:haul-1`
  ledger posting, cash `9,834,347 → 9,834,247` (−100¢ = 50 L × 2 ¢/L).
- **Real cash settlement.** The ledger posts debit `utilities` / credit `cash`
  and the result returns `costCents`, `cashCents` and `ledgerPostingId`.
- **Idempotency works.** Repeating the same `actionId` returns
  `ALREADY_APPLIED` with identical water and cash (no double charge). A fresh
  unique `actionId: 'haul-2'` the same day is accepted (`newWaterL 100`, −100¢).
  The default key (`actionId` omitted) allows one haul per colony per day and
  refuses the second with `ALREADY_APPLIED`.
- **Validation edges work:** `quantityL 0` and `301` → `VALIDATION_ERROR`
  (cap 300 L = `COLONY_WATER_DEFAULT_L × 75`); unknown colony `B-999` →
  `NOT_FOUND` (raw code `UNKNOWN_ID`).
- **Cap and cost are published** in `get_observation` (`waterHaulCostCents`,
  `waterCapacityL`, `waterCoverDays`) via `colonyWaterHaulCostCents` and the
  `COLONY_WATER_DEFAULT_L * 75` capacity.

## What is broken or missing for an AI agent

| Id | Severity | Finding |
|---|---|---|
| M-01 | Medium-High | **Overbuy is billed.** `manageBeesWater` computes `costCents = colonyWaterHaulCostCents(quantityL)` on the *requested* volume, then clamps `newWater = Math.min(maxWaterL, current + quantityL)` (`registry-livestock-bees-actions.ts` lines 476 and 528). Probe: `waterL 290`, request 50 L → 100¢ charged, only 10 L accepted (`newWaterL 300`); 40 L (80¢) is paid for and discarded. |
| L-04 | Low | There is no natural refill path: `waterL` is only ever raised by `manage_bees action=water` (a `rg` over `src/` finds no rain/pond refill of colony water). That is defensible as a "water as a separate apiary resource" decision, but it should be stated in the `manage_bees` description. |
| L-05 | Low | The 300 L cap is not documented in the tool description; the agent only discovers it from the observation or a `VALIDATION_ERROR`. |

## Fixes (exact symbols)

- **M-01** — in `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`
  charge only what is accepted:
  `const acceptedL = Math.min(quantityL, maxWaterL - (colony.colony.waterL ?? 0));`
  and use `colonyWaterHaulCostCents(acceptedL)` (or reject the request with
  `CAPACITY_EXCEEDED` when `acceptedL <= 0`). Return `acceptedL` alongside
  `quantityL`.
- **L-04 / L-05** — extend the `manage_bees` action list description in
  `src/farmbench/tools/livestock/apiary.ts` with "water: haul up to 300 L at
  2 ¢/L (no rain refill)".

## Verification evidence

`probes/probe-refill.seed1.ts` run on seed `1`; raw output in
`probes/probe-refill.seed1.out`. Note: the probe creates a fresh session after
the 4-phase depletion because the original session enters its reflection phase
(an unrelated dispatcher budget behaviour).

