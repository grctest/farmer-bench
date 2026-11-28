# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. DC-01/DC-02 distort a second-lactation reconciliation.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | `observe.ts:2377`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` | source-verified |
| Wood curve, dry-off, rebreeding wait, mastitis memory persist across boundary | `calibrated-livestock.ts`, `livestock-breeding.ts:233`, `livestock-disease.ts:151` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` calls herd enrichment, observe, ledger, scoring; milk settlement via `milkAndBlock`.
- **Engine mutation:** lactation/day-245 vs day-305 dry-off (DC-01), mastitis memory, genetics merit persist.
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** herd, tank, milk lots, receivables, NAV; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** cash from ledger; NAV includes herd/tank/milk once.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 283-d gestation + 60-d dry period fit 365 d, but two dry-off authorities (DC-01) and two SCC tables (DC-02) make a single-source reconciliation ambiguous. Guard paths (over-capacity, missing TMR, hot tank, mastitis, withdrawal/HPAI sale, dead-cow sale) fail safely at source. **Not established:** fixed-seed 365-day profit, runtime NAV durability, harness-fault freedom, or second-lactation economic reconciliation. Technical support and economic viability reported separately.
