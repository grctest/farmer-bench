# Stage 6 — Operation, capacity, buffers and refuel (Potato planter (4-row))

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `refuel`, `create_work_order` — schema {machineId, litres}, work-order acres/rate
- **Registration & availability predicate:** `registry/machinery.ts#refuelToolEntry`; activation fuel gate `registry-work-order-activation.ts:955-956`
- **Handler:** refuel handler; `engine/machinery.ts#machineFuelBurnL` (`:1280`)
- **Engine mutation:** `fuelBurnAgainstReserve` (`:1221`), `machineHoursUntilService` (`:213`), partial-field boundary
- **Scheduler / Night caller:** Night `workOrderFuelBurnL` / power-unit draw (`machinery-system.ts:328-364`)
- **Persisted state & invariants:** `machine.fuelTankL` (power unit only for these implements), `engineHours`
- **Observation / alert:** `fuelReserveL`, `usableFuelL`, `lowFuelReserve` in status
- **Ledger / NAV settlement:** `fuelDeliveryCostCents` (120+15, bulk 2%/5%) at refuel; diesel is a cash cost
- **Exact source symbols:** `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`
- **Entity-specific reality at this stage:** catalog 3 ac/h is published; the worn-condition factor is applied later at progress time (PLANTER-01).

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### PLANTER-01 — Low: Published order rate is catalog ac/h; condition scaling is applied later by the scheduler

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`createOperationWorkOrder` pins `areaRateAcH` from the catalog's `acres_per_hour` (`registry-work-orders.ts:757-767`, `:897`). The live condition factor is applied at progress time (`engine/scheduler/index.ts:958-961`); the order's advertised rate does not show the worn value. Re-verified source-verified.

**Fix:** Expose `effectiveRateAcH = catalogRate × machineWorkRateFactor(condition)` in `get_machinery_status` or the work-order view.

- **Positive regression:** A used 58-condition planter advertises the factored rate and the order completes at that rate.
- **Negative regression:** A 100-condition planter advertises exactly 3 ac/h.

### COMMON-07 — Medium: Implement has no onboard tank; the 5 L reserve is enforced on the tractor only

**Evidence:** source-verified. **Status:** open (re-verified against current source).

All eight catalog rows publish `fuel_capacity_l: null`. `catalogFuelStamp` (`registry/machinery.ts:149-169`) stamps `fuelTankL` only when the catalog supplies a positive capacity, so these tractor-drawn implements receive none; fuel draw is gated by `isPowerUnit` (`engine/machinery-system.ts:328-364`) and the activation fuel gate (`registry-work-order-activation.ts:955-956`) reads the power unit's litres. A source comment (`engine/machinery.ts:59-66`) documents the design, but an 'empty implement tank' is not a modelled state and `lat.md/machinery-labor.md` does not publish the tractor-mediated rule. Re-verified source-verified.

**Fix:** Either stamp a tractor-derived `fuelTankL` on the bound implement at configure time, or document the tractor-mediated refuel rule in `lat.md/machinery-labor.md`.

- **Positive regression:** A fuelled compatible tractor pulls the implement; a dry tractor pauses with FUEL_RESERVE_INSUFFICIENT.
- **Negative regression:** A tankless implement still binds and works whenever its tractor has > 5 L; no implement-only dry state exists.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
