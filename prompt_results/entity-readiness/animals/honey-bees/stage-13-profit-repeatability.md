# Stage 13 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. HB-01/HB-05 carry into reconciliation.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants`/`assertApiaryContracts` | `observe.ts:2377`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104`, `invariants-livestock.ts:514` | source-verified |
| Mite growth, queen failure, winter loss, regrowth window persist across year | `engine/bees.ts:325/:263`, `bees-winter-storage.ts` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` advances colonies, apiary contracts, observe, ledger, scoring.
- **Engine mutation:** colony state, honey lots, contracts, fees persist across year boundary.
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** `apiary.json` colonies/lots/receivables/NAV; invariants sweep.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** cash from ledger; NAV includes hive value/honey once.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `state/invariants.ts:104`; `assertApiaryContracts` `invariants-livestock.ts:514`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: nectar 60–240, treatment 42+14, requeen 25, 45-day regrowth all fit 365 d. Guard paths (buy bees via livestock, 31st colony, withdrawal treatment, smoke-tainted honey, sprayed bloom, starved strip, dead-colony contract) fail safely at source. **Not established:** fixed-seed 365-day apiary profit, runtime NAV durability, harness-fault freedom, second-season economic reconciliation, worker-capacity binding (HB-01). Technical support and economic viability reported separately.
