# diesel — FarmBench individual-entity readiness audit

Input entity: `diesel` fuel product. Prompt: `prompts/plan-prompt/input-12-diesel.md`.
This is a **source-verified re-audit of the current codebase**; the prior report in
this folder was treated as a historical lead only and overwritten.

## Persona / lens (declared, not runtime-probed)

| Item | Value |
|---|---|
| Fixed seed | `1` |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, `rulesetId: 'realism_v1'`) |
| Opening scenario | canonical opening, `standard` difficulty (1,000 L summer clean diesel lot `L-001`, `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`; 10,000,000c starting cash) |
| Horizon | 365-day crop year, four phases/day |
| Runtime probe | **Skipped** — no explicit operator authorization. No `bun test`, no check chain, no live provider. Runtime behavior was **not re-probed**; all evidence is static source/committed-artifact/historical. |

No seed-1 profitability claim is made. Economic attribution is itself a finding
(D-06), so the economic result is reported as *not established*, not as a pass.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Catalog price authority, volume-only
  bulk tiers with a 120c/L floor, one-time delivery posting under a unique lot id,
  shock expiry, reserve-bounded burn and cold-weather authorities are live in the
  current source. But a fractional delivery shortfall throws a harness error
  (D-02), machine-tank overfill is silently truncated (D-03), burn is priced with
  the delivery fee and bulk-tier function (D-04), active rationing does not cap new
  fuel deliveries (D-08), and winter grade is a boolean overwrite rather than a
  settled swap (D-07).
- **Economic result: Not established (not attributable).** Fuel moves through the
  ledger and NAV, but no per-enterprise/per-operation fuel attribution exists
  (D-06), and no fixed-seed dispatcher run was executed.

## Stage index (section 3)

One document per entity-specific stage. Gates are E=Exposed, R=Reachable,
X=Executed, F=Effective, O=Observable/recoverable, S=Settled/durable,
P=Repeatable/economical.

| # | Stage | Document | Gate result |
|---|---|---|---|
| 1 | Catalog identity | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) | fully functional (parity caveats D-09, D-10) |
| 2 | Delivery pricing | [stage-2-delivery-pricing.md](stage-2-delivery-pricing.md) | partially functional (D-02, D-09) |
| 3 | Tank bound | [stage-3-tank-bound.md](stage-3-tank-bound.md) | partially functional (D-02, D-03, D-07) |
| 4 | Burn authority | [stage-4-burn-authority.md](stage-4-burn-authority.md) | partially functional (D-04) |
| 5 | Shock behaviour | [stage-5-shock-behaviour.md](stage-5-shock-behaviour.md) | partially functional (D-08) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/fuel.json#diesel` — base 120c/L, `price_index: diesel`, supplier `fuel_terminal`, two `quote_adjustments`.
- `src/farmbench/engine/fuel-pricing.ts` — `#FUEL_BULK_DISCOUNT_TIERS` (1,000 L/5%, 500 L/2%), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (15), `#DIESEL_PRICE_CENTS_PER_L` (120 fallback), `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`.
- `src/farmbench/engine/machinery.ts` — `#refuelTank`, `#YARD_TANK_CAPACITY_L` (2,000), `#FUEL_TANK_RESERVE_L` (5), `#fuelBurnAgainstReserve`, `#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#COLD_WEAR_MULTIPLIER` (4), `#COLD_START_UPSET_PCT` (0.25).
- `src/farmbench/tools/registry/machinery-logistics.ts` — `refuelToolEntry` (`refuel`), `#orderYardFuel`, `#scheduleFuelDelivery`, `TANK_FULL`, `TANK_CAPACITY`.
- `src/farmbench/engine/machinery-system.ts` — `#deliverDueFuel`, burn/reserve pass, `#createMachinerySystem`.
- `src/farmbench/engine/supply-shocks.ts` — `#supplyShockRationingPct`, `#expireSupplyShocks`, `#activeSupplyShocks`, `#revalidateSupplyShockExposure`.
- `src/farmbench/engine/scoring.ts#computeNav` via `#collectRawSums` (inventory lots, including diesel, enter NAV).

## Resolved since prior audit (source-checked, not re-reported as open)

- **Catalog price authority** — `dieselQuoteCentsPerL` reads the catalog base; no caller price key is exposed on `refuel` (`input-schema-fallbacks.json`).
- **Volume-only tiers and floor** — `fuelBulkDiscountRate(litres)` selects the highest qualifying tier with no stacking; `fuelDeliveryCostCents` floors at `Math.max(120, quote)`.
- **One-time delivery posting and unique lot** — `scheduleFuelDelivery` stamps a unique `FUEL-`/`FUEL-LOT-` id; `deliverDueFuel` skips a lot id already present.
- **Active-only shock expiry** — `activeSupplyShocks` filters on `status === 'active'` and the expiry date; `createSupplyShockSystem` is registered in `systems.ts`.
- **D-01 (prior) — full-tank winter swap destroys litres: resolved as stated.** The live `refuel` handler returns `TANK_FULL` before any grade write when `space <= 0` (`machinery-logistics.ts:903-916`), and there is no tool that zeroes on-board diesel to switch grade. The residual grade-consistency caveat is re-reported as new finding **D-07**, not as D-01.
