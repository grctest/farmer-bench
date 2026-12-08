# Verification - machine age/condition

## Fixed setup
- Seed: 42; current ruleset; "standard diversified farm"; horizon 365 days.
- Runtime behaviour: **not re-probed**.

## What I verified (source-verified)
- `machineAgeYears` is the hours proxy and is used by `machineAgeYearsAt` fallback, NAV, direct sale and auction (`machinery.ts:1712-1758,565-580,1822-1878`).
- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` reaches settlement through `auctionRealisedGrossCents` (`machinery.ts:1703,1855-1859`; `machinery-auction.ts:199`).
- `USED_MACHINE_CONDITION = 58` is applied at used purchase (`machinery.ts:639`; `tools/registry/machinery.ts:1154`).
- `fullConditionValueCents` is a stable basis independent of hours (`machinery.ts:474-485`).
- Repair path writes condition + resale into state and charges cash (`machinery.ts:448-457,541-554`; `machinery-repair.ts:303-372`).
- `collectRawSums` sums `resaleValueCents` (`scoring.ts:574-577`).
- `sell_machine` uses `machineSaleQuoteCents` and ignores caller price (`tools/registry/machinery.ts:1445-1559`).

## What I could not verify
- Dispatch availability of every repair/sale tool in each state (only registration/phase traced).
- A 365-day repair-and-resell outcome - **not re-probed**.
- Whether the 0.04 age constant is calibrated (it is marked provisional).

## Queries used
- `grep` for `machineAgeYears|fullConditionValueCents|USED_MACHINE_CONDITION|AUCTION_AGE_DEPRECIATION_PER_YEAR` across `src/farmbench`.
- Reads: `machinery.ts:440-699,1060-1104,1680-2019,2480-2519`; `machinery-repair.ts:230-409`; `scoring.ts:1-60,255-294,540-779`; `transaction-friction.ts:120-169`; `tools/registry/machinery.ts:1440-1559`.

## Evidence-class summary
- source-verified: AC-1, AC-2, AC-3, AC-0 (no-defect).
- committed-artifact: AC-4 (provisional comment) and lat `machinery-labor.md`.
- runtime-probed: none.

## Enhancement pass
Re-verified the AC findings against current source (no harness, model provider or lat CLI run; no dispatcher probe authorized).
- Re-verified: `machineAgeYears`/`machineAgeYearsAt` (`machinery.ts:1712-1758`); `withRecomputedResale` and its callers (`machinery.ts:295,454,541-554,2378`; `machinery-system.ts:2588`; `infrastructure-assets.ts:1396`; `crop-completion-harvest.ts:316`; `machinery-configure.ts:564`; `events.ts:1029`); `realisticResaleValueCents`/`appraisalResaleCents` (`machinery.ts:565-580`, `transaction-friction.ts:127-142`); NAV bucket (`scoring.ts:574-577`); repair quotes and returns (`machinery-repair.ts:293-312,414-419`); `repairValueGainCents`/`repairNetNavCents` (`machinery.ts:1066-1090`); `sell_machine` (`tools/registry/machinery.ts:1445-1577`); age constant (`machinery.ts:1697-1705`).
- Could not verify: any 365-day repair-and-resell outcome; dispatch availability per state. Runtime **not re-probed**.
- Grep/read queries used: `machineAgeYears|fullConditionValueCents|USED_MACHINE_CONDITION|AUCTION_AGE_DEPRECIATION_PER_YEAR`; `withRecomputedResale\(`; reads of `machinery.ts:270-306,440-699,1050-1109,1680-2019`, `machinery-repair.ts:230-419`, `machinery-system.ts:2575-2599`, `events.ts:1020-1039`, `scoring.ts:540-599`.
- Evidence-class summary: source-verified - AC-0, AC-1, AC-2, AC-3; committed-artifact - AC-4; runtime-probed - none.
- Dispositions: 3 confirmed / 2 corrected (AC-1, AC-2) / 0 invalidated / 0 new.
