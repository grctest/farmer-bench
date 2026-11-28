# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. AF-03/AF-04 affect effect attribution.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`assertStateInvariants` | `observe.ts:2377`, `ledger.ts`, `state/invariants.ts:104` | source-verified |
| Condition/rule persistence and 2 kg/head effect across year | `automation-assets.ts`, `automation-effects.ts:66` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` runs Night automations, observe, ledger; effect draws 2 kg/head.
- **Engine mutation:** condition/wear/service/rule persist; inventory delta real.
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** asset/rule/inventory/NAV; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** capital + service once; no double count.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 2,500,000¢ capital + 180,000¢ service + power + 1.5 h/day saved vs 2 kg/head inventory draw. A standing rule with no executed effect is not profitability; `applied` misreport (AF-03) and unbound scope (AF-04) distort effect attribution. **Not established:** fixed-seed 365-day feeder profit, runtime NAV durability, harness-fault freedom, second-season reconciliation. Technical support and economic viability reported separately.
