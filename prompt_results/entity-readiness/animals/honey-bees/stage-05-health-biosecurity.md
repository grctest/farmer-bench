# Stage 5 — Health and biosecurity (varroa/queen)

**Verdict: Mostly functional.** All catalogued clocks are read by the colony update/treatment paths. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Mite start 0.1, growth 0.001/day, mortality 0.0005 | `apiary.json:13`, `:17-18`; `bees.ts:325-354` | source-verified |
| Treatment day 42, 14-day withdrawal (calibrated 56), efficacy 0.83/0.92 | `apiary.json:20-23`; `calibrated-livestock.ts:302-303`; `bees.ts:1215-1222` | source-verified |
| Queen failure 0.175, queenless 7.5%/wk, requeen 25 d | `apiary.json:24-27`; `apiary-gates.ts` (`splitGate` recovery) | source-verified |
| Smoke taint onset 55, grade downgrade | `apiary-quality.ts:46`, `:78-83`; `bees.ts:776` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=treat/requeen/grade/clean_storage`; no caller-supplied mite load or queen status.
- **Handler / engine mutation.** `updateColony` advances population, honey, mites and health from persisted state; treatment stamps `miteTreatment` and `honeyWithdrawalUntilTick`; requeening stamps `requeenUntilTick` with a 25-day recovery.
- **Night caller.** Apiary night tick applies all clocks.
- **State + invariants.** `colony.miteLevel`, `queenStatus`, `requeenUntilTick`, `honeyWithdrawalUntilTick`; invariants bound dates/status.
- **Observation / alert.** Queenless and withdrawal alerts name `manage_bees action=requeen`/`harvest` timing.
- **Ledger / NAV.** Treatment/requeen costs posted (`calibratedQueenReplacementCents=4500`); withdrawal blocks honey cash.
- **Exact source symbols.** `updateColony` `bees.ts:325`; `deriveSplitReady` `:252`; `hiveMoveStress` `:459`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Treatment inside withdrawal blocks honey sale (`honeyWithdrawalUntilTick`, `registry-apiary-harvest.ts:56`). Pass.
- Requeen recovery is gradual (25 d), not instant. Pass.
