# Stage 6 — Operation, capacity, buffers and refuel (Lime-capable spreader)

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
- **Entity-specific reality at this stage:** 400 kg kit weight is not a per-pass cap (LIME-01); working width 12.2 m is disclosed in the lime order data.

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

### LIME-01 — Medium: The advertised 400 kg 'hopper capacity' is a weight stamp, not a per-pass tonnage cap

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`lime_spreader_kit.weightKg = 400` and `priceCents = 60000` (`engine/machinery.ts:972-977`) feed `factoryOptionsAdjustments` (`:1029-1039`) and the installed-options stamp. No lime work-order path caps tons per pass by 400 kg; the kit gate is ownership/option only (`registry-work-order-lime.ts:125-155`). Re-verified source-verified.

**Fix:** Add a `limeHopperCapacityKg` stamp and a `SPREADER_CAPACITY_EXCEEDED` refusal in `src/farmbench/tools/registry-work-order-lime.ts`, or retitle the 400 kg option as ballast weight in the catalog and prompt.

- **Positive regression:** A 12.2 m pass demanding 500 kg with a 400 kg cap -> refused with an enabling tool.
- **Negative regression:** A pass at or below the cap is accepted and the lime inventory debit equals tonsPerAcre × acres.

### COMMON-07 — Medium: Implement has no onboard tank; the 5 L reserve is enforced on the tractor only

**Evidence:** source-verified. **Status:** open (re-verified against current source).

All eight catalog rows publish `fuel_capacity_l: null`. `catalogFuelStamp` (`registry/machinery.ts:149-169`) stamps `fuelTankL` only when the catalog supplies a positive capacity, so these tractor-drawn implements receive none; fuel draw is gated by `isPowerUnit` (`engine/machinery-system.ts:328-364`) and the activation fuel gate (`registry-work-order-activation.ts:955-956`) reads the power unit's litres. A source comment (`engine/machinery.ts:59-66`) documents the design, but an 'empty implement tank' is not a modelled state and `lat.md/machinery-labor.md` does not publish the tractor-mediated rule. Re-verified source-verified.

**Fix:** Either stamp a tractor-derived `fuelTankL` on the bound implement at configure time, or document the tractor-mediated refuel rule in `lat.md/machinery-labor.md`.

- **Positive regression:** A fuelled compatible tractor pulls the implement; a dry tractor pauses with FUEL_RESERVE_INSUFFICIENT.
- **Negative regression:** A tankless implement still binds and works whenever its tractor has > 5 L; no implement-only dry state exists.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
