# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Varroa 0.1 start, +0.001/day, peak ~day 190; treat day 42, 14-day withdrawal | `engine/bees.ts:325`, `engine/bees-mite-constants.ts`, `apiary-quality.ts:88` | source-verified |
| Treatment efficacy 0.83 immediate / 0.92 cumulative | `engine/bees-mite-constants.ts` | source-verified |
| Queen failure 0.175/yr, queenless −7.5%/wk, requeen 25 d | `engine/bees.ts:325/:263` | source-verified |
| Treatment inside withdrawal blocks honey sale/contamination | `livestock-health.ts:66`, `engine/bees.ts`, `community.ts:312` | source-verified |
| Caller cannot self-report mite load/queen status | `updateColony` reads persisted state | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=treat/requeen/check_mites`.
- **Registration/availability:** apiary tools require colonies; withdrawal gate on honey sale.
- **Handler:** `updateColony` advances mites/queen/health from persisted state; treatment stamps withdrawal.
- **Engine mutation:** mite load, queen state, population, withdrawal in `apiary.json`.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** colony state; `assertApiaryContracts`.
- **Observation/alert:** mite/queen/withdrawal alerts in `buildObservation`.
- **Ledger/NAV:** treatment cost posts once; contaminated honey blocked.
- **Exact symbols:** `updateColony` `bees.ts:325`; `deriveWinterRisk` `:263`; `withdrawalTicksRemaining` `livestock-health.ts:66`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Varroa/queen/treatment clocks live and persisted (pass). Withdrawal blocks honey sale (pass). Requeen takes 25 d, not instant (pass). No caller self-report (pass).
