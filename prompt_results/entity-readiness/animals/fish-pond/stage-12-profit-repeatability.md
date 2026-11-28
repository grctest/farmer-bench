# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. FP-02 labour-binding gap carries into reconciliation.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | `observe.ts:2377`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` | source-verified |
| Season chain, 120-d growth, 0.005 mortality, grade thresholds persist across year | `animal-enterprises.ts:13-15/:48/:524`, `engine/tick.ts:80` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` advances aquaculture, observe, ledger, scoring.
- **Engine mutation:** pond/growth/survival/grade persist across boundary.
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** ponds, fish inventory, receivables, NAV; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** cash from ledger; pond capital + fish lots counted once.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 120-d growth fits 60–330 season; 500¢/lb × 1.1/1.0/0.85 at 1.5 lb/fingerling net of 0.005/day mortality. Guard paths (21st pond, overstocking, out-of-season harvest, water shortfall, underfed fish, dead-fish sale) fail safely at source; FP-01 water guard is now real. **Not established:** fixed-seed 365-day profit, runtime NAV durability, harness-fault freedom, second-cycle economic reconciliation, worker binding (FP-02). Technical support and economic viability reported separately.
