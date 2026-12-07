# Stage 6 - Spring build

**Agent goal:** surviving colonies drive honey flow and pollination contracts in spring.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=split`, `manage_bees action=offers`, `manage_bees action=accept_contract` |
| Registration / availability | split at `src/farmbench/tools/livestock/registry-livestock-bees.ts:213`; contracts at `apiary.ts:20` |
| Handler | `manageBeesSplit` (`registry-livestock-bees-actions.ts:969`), `manageApiaryContracts` (`registry-apiary-contracts.ts:222`) |
| Engine mutation | split halves population/honey/syrup; new daughter colony; contracts reserve colonies |
| Scheduler / Night caller | apiary TickSystem for nectar flow and contract settlement |
| Persisted state / invariants | new colony id from high-water mark; `apiaryColonyHighWater` |
| Observation / alert | `splitReady` and `splitBlockers` in quality tool; split alert (`src/farmbench/engine/bees.ts:956`) |
| Ledger / NAV | split debits `veterinary`, credits `inventory`; daughter carries value |
| Source symbol | `src/farmbench/engine/bees.ts:1523` (`springSurvivors`), `src/farmbench/engine/apiary-gates.ts:87` (`splitGate`) |
| Evidence class | source-verified |

## Trace

Winners of the day-365 draw get `springSurvivors` and `winterLossAppliedYearIndex`
(`src/farmbench/engine/bees.ts:1523`). Spring nectar flow resumes at day 60 of the next year
(`nectar_season_start_day`), and `splitGate` requires queenright status, >=10,000 population,
>=50 health, no withdrawal, >=5 kg syrup and enough remaining season
(`src/farmbench/engine/apiary-gates.ts:87`).

The structural limit: a single 365-day run ends on the night winter loss settles, so the survivors
never get a spring day inside the same scored horizon. Spring build is only observable on year 2
(F37-5).

## Stage gates

- Exposed: yes.
- Reachable: yes (multi-year).
- Executed: not within a one-year horizon.
- Effective: split and spring flow are real when a second year runs.
- Observable/recoverable: split readiness is visible.
- Settled/durable: persisted.
- Repeatable/economical: yes.

**Verdict: partially functional** - live mechanics, but not rewardable inside a single 365-day run.
