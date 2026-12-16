# Input bulk-buyer farmer — agent readiness audit (v6)

**Persona:** procurement timer. Edge is buying low: macro signals, bulk tiers, tank reserves, shock cover.
**Assigned prompt:** `prompts/scenario-prompts/65-input-bulk-buyer-farmer.md`

**Verdict: Partially functional.**
- Technical support: ordering and bulk discounts are wired, but diesel delivered into the yard tank carries no persisted grade, so a machine draw refuses it; the macro energy leg and delivered-price floor also blunt the timing edge.
- Economic result: **not established** (source-only; no authorized fixed-seed probe).

## Audit basis

- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365-day (1,460-tick) horizon. No runtime probe was authorized; nothing below is `runtime-probed`.
- Docs consumed: all non-test Markdown directly under `lat.md/` (frontend web-client/dashboard docs out of scope), root `README.md`, `CHANGELOG.md`; focus on machinery-labor, events-markets, finance, scheduler, scoring, tool-*.
- Source traced: `TOOL_REGISTRY` → `inputsToolEntries` / `refuelToolEntry` → `placeInputOrder` / `refuel` → `machinery.ts` fuel helpers / `fuel-pricing.ts` → `orderYardFuel`/`scheduleFuelDelivery` → Night `inventoryCarryChargeNight` / `dieselQuoteCentsPerL` → ledger and invariants.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Macro pricing | partially functional | [stage-2-macro-pricing.md](stage-2-macro-pricing.md) |
| 3 | Bulk fuel | partially functional | [stage-3-bulk-fuel.md](stage-3-bulk-fuel.md) |
| 4 | Bulk inputs | fully functional | [stage-4-bulk-inputs.md](stage-4-bulk-inputs.md) |
| 5 | Shocks | partially functional | [stage-5-shocks.md](stage-5-shocks.md) |
| 6 | Cash interplay | partially functional | [stage-6-cash-interplay.md](stage-6-cash-interplay.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| IB-1 (F-01) | High | Yard diesel deliveries persist no fuel grade, and the yard draw refuses ungraded lots, so restocked yard fuel cannot be burned by a machine | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#refuelToolEntry`; `src/farmbench/engine/machinery.ts#persistedFuelGrade` |
| IB-2 (IB-04/F-03) | Medium | Energy leg of macro coupling never receives a move: `macroCouplingReadout` hardcodes `energyMovePct: 0`, so diesel's 0.6 and fertilizer's 0.25 energy betas are inert | `src/farmbench/engine/input-market.ts#macroCouplingReadout`, `#macroAdjustedUnitPriceCents` |
| IB-3 (F-07) | Low | `input_delivery` is not a payable kind; prepaid orders never appear on the payable wall (exposure only in `inputOrdersInTransitCents`) | `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` |
| IB-4 | Low | `fuelDeliveryCostCents` floors the per-litre base at the 120c fallback, so a cheaper catalog/shock diesel quote cannot lower the delivered price | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` |

Resolved / not reproduced in current source: IB-01 (shock system enabled), IB-02 (`inventoryCarryChargeNight` wired into `createFinanceSystem`), IB-03 (`chemical_dealer` and `fuel_terminal` publish bulk-discount tiers in the product catalog). See [verification.md](verification.md).
