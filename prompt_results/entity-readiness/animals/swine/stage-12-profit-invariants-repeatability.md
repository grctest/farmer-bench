# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. SW-01 limits compliance repeatability.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | `observe.ts:2377`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` | source-verified |
| Night reproduction/ration/mortality persist across year boundary | `advanced-reproduction.ts:214`, `livestock-tick.ts` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance`, `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration provider-visible.
- **Handler:** `runTick` calls herd enrichment, observe, ledger, scoring; Night reproduction via `advanceReproductionNight`.
- **Engine mutation:** farrowing interval, replacement, colostrum effect, disease memory persist; reportable-disease memory absent (SW-01).
- **Scheduler/Night:** Night settlement in `runTick`.
- **Persisted state/invariants:** herd, ration, receivable, NAV; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state + next tool.
- **Ledger/NAV:** cash from ledger; NAV includes herd/ration/receivable once.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 114-d gestation + 160-d interval + 120-d finish all fit 365 d. Guard paths (over-capacity, missing soy, heat wave, withdrawal sale, dead sale) fail safely at source; ASF-lock guard path cannot be exercised because the lock is absent (SW-01). **Not established:** fixed-seed 365-day profit, runtime NAV durability, harness-fault freedom, or a second-cycle economic reconciliation. Technical support and economic viability reported separately.
