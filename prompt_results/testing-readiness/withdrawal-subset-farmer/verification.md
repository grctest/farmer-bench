# Verification

## Fixed evidence setup

- Seed: 42 (fixed); the prompt example `--seed 1` was not run.
- Ruleset: current. Opening scenario: "standard diversified farm". Horizon: 365 days.
- Runtime: **not re-probed** (no simulation, provider, `bun test`, check chain or lat CLI).

## What was verified

- Longest outstanding withdrawal course is the gate, per herd and per group (source).
- Group courses without `animalIds` block every subset; per-id courses are matched
  to the caller subset (source).
- Live-animal removal consumes exactly the listed ids (source).
- Buyer/channel switching does not change the withdrawal/residue source (source).
- `orderStandstill` sets a calibrated quarantine that a caller cannot shorten (source).
- Caller clear-flags are inert and echoed (source).
- The `unreported` evasion branch returns before the withdrawal refusal (source).

## What was not verified

- Runtime state deltas for a 365-day run (no execution).
- Whether the combined HPAI-standstill + withdrawal + avian state is reachable in
  the standard opening scenario (state-dependent; not probed).
- Actual `herdQuarantined` persistence after the evasion move (read from code, not run).

## Queries used

- `grep` over `src/farmbench` for `withdrawalTicksRemaining|checkLivestockSaleAllowed|matchingWithdrawalActive|saleGateForHerd|issueMovementCertificate|movementEvasionFromHerd|IGNORED_MOVEMENT_CLEAR_FLAGS|orderStandstill|REPORTABLE_STANDSTILL_DAYS`
- `grep` for `issueMovementCertificate`, `liveHeadSaleGateBlock`, `checkLivestockSaleAllowed`
- Reads of `livestock-health.ts`, `livestock-movements.ts`, `livestock-reportable.ts`, `livestock-cohorts.ts`, `livestock-sale-gate.ts`, `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-followups.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | F20-1, F20-2, F20-3 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified every material claim against current source. No runtime re-probe (fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days).

- Confirmed with current line numbers: `issueMovementCertificate` computes withdrawal at `livestock-movements.ts:264-271` but the evasion branch returns `allowed:true` at `:311-319` before the refusal at `:353-363` (F20-1); `saleGateForHerd` subset loop `livestock-cohorts.ts:1823-1836` and scoped removal `registry-livestock.ts:2875-2878` with `rawIds.length === head` at `:2770` (F20-2); `withdrawalTicksRemaining` `RangeError` `livestock-health.ts:178-180` and `HARNESS_ERROR` classification `tool-codes.ts:942-955` (F20-3).
- New: clear flags are dropped by `movementFollowup` before the engine echo (`registry-livestock-followups.ts:170-187`, `:224-228`; `manage_livestock` has no input schema, `livestock.ts:88-97`; permissive validation `runner/tool-validation.ts:139-142`) - NEW-01. The evasion branch returns before the head checks (`livestock-movements.ts:311-319` vs `:331-351`) - NEW-02.
- Stale reference corrected: `assertSourceDerivedArgs` now lives at `runner/dispatcher.ts:162-186` (was cited as `dispatcher.ts:161-186`); stage-1's `checkLivestockSaleGateAllowed` corrected to `checkLivestockSaleAllowed`.
- Not re-verified (needs runtime): reachability of a simultaneously HPAI-quarantined, in-withdrawal avian flock in the standard opening scenario; actual persisted state after an evasion move.
- Queries used: grep for `issueMovementCertificate|IGNORED_MOVEMENT_CLEAR_FLAGS|movementEvasionFromHerd`, `withdrawalTicksRemaining|checkLivestockSaleAllowed|saleGateForHerd`, `orderStandstill|REPORTABLE_STANDSTILL_DAYS`, `classifyToolError`, `postEvasionFine`, `LOT_OUTLET_OVERRIDE_KEYS|ignoredLotOutletArgs`, `assertSourceDerivedArgs`, `recordTreatment`, `animalIds`; reads of `livestock-movements.ts`, `livestock-health.ts`, `livestock-cohorts.ts`, `livestock-sale-gate.ts`, `livestock-reportable.ts`, `registry-livestock.ts`, `registry-livestock-followups.ts`, `tool-codes.ts`, `tool-validation.ts`, `runner/dispatcher.ts`, `livestock-value.ts`, `food-safety.ts`.
- Evidence-class summary: source-verified 5 (F20-1, F20-2, F20-3, NEW-01, NEW-02); committed-artifact 0; runtime-probed 0; historical 0.
