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
