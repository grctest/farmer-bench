# Gate 9 — Settled and durable

Chore, disposal, liability, and replacement cash plus NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Paid chores, disposal, bite liability, and `buy_livestock` replacement | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Registration/availability predicate | Cap `WORKING_DOG_CAP` (4) enforced at buy; overrun rejected | `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP` |
| Handler | Single-writer chore/assignment/liability postings with idempotent guards | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` |
| Engine mutation | One labor/cash or losses/cash entry per action; finance derived from posted ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Scheduler/Night caller | Mortality and predation deaths settle through the same integer-debt path | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Ledger, liabilities, herd head/health, and assignments persist across ticks and years | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | NAV breakdown reconciles cash, liabilities, and livestock value | `src/farmbench/engine/scoring.ts#computeNav` |
| Recovery action | Duplicate walks, chores, disposals, and replacement claims cannot double-post | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | Carcass disposal costs post; no carcass sale mints cash | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` |
| Ledger/NAV settlement | `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` post once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
