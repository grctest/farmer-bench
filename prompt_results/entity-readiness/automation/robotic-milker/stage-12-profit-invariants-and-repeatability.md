# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. RM-02/RM-03 affect effect attribution.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`assertStateInvariants` | `observe.ts:2377`, `ledger.ts`, `state/invariants.ts:104` | source-verified |
| Condition/rule persistence and stamp effect across year | `automation-assets.ts`, `automation-effects.ts:215` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` runs Night automations, observe, ledger; effect stamps herd.
- **Engine mutation:** condition/wear/service/rule persist; stamp consumed by collect/tick.
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** asset/rule/herd/NAV; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** capital + service once; no double count; milk cash from collect only.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 18,000,000¢ capital + 900,000¢ service + power + 4 h/day saved vs a stamp-only effect (no direct milk). A standing rule with no executed effect is not profitability; `applied` misreport (RM-03) and stamp-only seam (RM-02) mean the expensive asset does not directly create saleable milk. **Not established:** fixed-seed 365-day milker profit, runtime NAV durability, harness-fault freedom, second-season reconciliation. Technical support and economic viability reported separately.
