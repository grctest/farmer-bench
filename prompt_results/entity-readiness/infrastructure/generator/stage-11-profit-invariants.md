# Stage 11 — Profit, invariants and repeatability

Reconcile a fixed-seed 365-day generator year and prove a second year persists condition, due day and failure history with invariants holding.

## Verdict

**Not verifiable for economics; source-supportable for durability.** No authorized probe was available and no committed generator economics artifact exists. The asset and power records are persisted, invariant-checked state.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| No generator in the opening scenario | `src/farmbench/engine/scenario.ts:195-201` | source-verified |
| Infrastructure generator registration: 100,000c for 20 kW/100 L | `src/farmbench/engine/infrastructure-service.ts:85-94`; `power-system.ts:98-99` | source-verified |
| Automation generator: 2,800,000c for 20 kW/200 L | `src/farmbench/engine/automation-profiles.ts:148-152` | source-verified |
| Repair cost is 15% of the registration basis (15,000c) | `src/farmbench/tools/registry/infrastructure.ts:176` | source-verified |
| Fuel refill is priced by `fuelDeliveryCostCents` | `src/farmbench/tools/registry/infrastructure.ts:730`; `fuel-pricing.ts` | source-verified |
| Power/asset state is persisted and invariant-checked | `src/farmbench/engine/state/invariants.ts:200`; `infrastructure-assets.ts:2949-3016` | source-verified |
| No fixed-seed generator economics evidence in `docs/` | not found in `docs/` scan | source-verified (absence) |

## Trace

- **Public tool/action:** register, inspect, repair, refuel, construct, status.
- **Registration/availability predicate:** cash.
- **Handler:** as stages 1–5.
- **Engine mutation:** persisted asset and power records.
- **Scheduler/Night caller:** infrastructure and power Night passes.
- **Persisted state/invariants:** asset array + `PowerState`.
- **Observation/alert:** status tools, reserve alert.
- **Ledger/NAV settlement:** registration/repair/refuel cash; NAV asset bucket.
- **Exact symbols:** `assertInfrastructureState`, `advancePowerNight`.
- **Evidence class:** source-verified; economics not verified.

## Economics (source-derived, not a profitability claim)

Fixed setup: seed 42, standard ruleset, "standard diversified farm", 365 days. Known outflows: −100,000c registration, −15,000c per full repair, fuel at the delivered price. Known avoided losses: automation downtime during grid outage, livestock/irrigation automation stops, optional NAV continuity (only when enabled). Because the same 20 kW can be obtained for 100,000c via registration vs 2,800,000c via the automation asset, the *relative* value is distorted, but absolute profitability is **not established** without a runtime.

## Repeatability

Condition, due day, failure and fuel stamps are persisted state updated in place and checked by invariants, so they survive tick/phase/year boundaries by construction. The overdue-arithmetic defect (G-02) makes the second year's failure risk artificially high. Runtime repeatability was not probed.
