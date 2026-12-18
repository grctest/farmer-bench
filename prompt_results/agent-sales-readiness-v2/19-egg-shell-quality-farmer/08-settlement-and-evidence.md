# Stage 8 — Settlement and evidence: does the value land over a 365-day year?

## What the docs promise

- [[lat.md/scoring.md#Scoring and benchmark#NAV and outcomes]] says NAV is the
  single value authority and both bases are always returned (scoring.md:11-13).
- [[lat.md/simulation.md#Simulation core#Absolute day and horizons]] fixes
  365 days × 4 phases = 1,460 ticks (simulation.md:41-47).
- [[lat.md/enterprise-economics.md#Enterprise economics]] says the lot-price
  authority is `settledLotPriceCents` (enterprise-economics.md:7).

## Where egg-sale value lands

`livestockSaleBookValueEntries`
(`src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`,
livestock-value.ts:369-439) builds one balanced posting:

| Leg | Account | Source |
|---|---|---|
| Sale proceeds (debit) | `cash`, or `receivables` for a processor pickup | registry-livestock-sales.ts:1487-1490 |
| Product book value (credit) | `inventory` | same |
| Removed live value (credit) | `livestock` | same |
| Shortfall (debit) | `losses` | livestock-value.ts:392-423 |
| Margin (credit) | `livestock_sales` | livestock-value.ts:424-429 |

So a completed direct egg sale raises cash and margin immediately; a
`channel: 'processor'` sale books a scheduled processor pickup and a
receivable (registry-livestock-sales.ts:1436-1455, 1487-1490). Inventory at
collection was already booked at catalog value with a `livestock_sales`
credit (registry-livestock.ts:1772-1804), so NAV moves once at collection and
once at sale, not twice.

NAV: egg inventory is an inventory asset; the layer herd contributes through
`livestockNavValueCents` (scoring doc, scoring.md:19). No egg-specific NAV
bucket exists.

## Buyer standing

`recordSaleReputation(state, 'processor', revenueCents)` runs on every
livestock product sale (registry-livestock-sales.ts:1499-1518;
`src/farmbench/engine/reputation.ts`, reputation.ts:252-259): +1 (+2 if revenue
≥ 50,000 cents). Processor standing is then read by:

- `futuresMaintenanceFloorCents` (`src/farmbench/engine/market-system.ts`,
  market-system.ts:1231-1240) — raises the futures maintenance floor when
  standing is low;
- option premium (`src/farmbench/tools/registry/advanced-systems.ts`,
  advanced-systems.ts:1106).

It is **not** read by the egg settlement: `settledLotPriceCents` is called
without `counterpartyScore` at registry-livestock-sales.ts:677-683. Buyer
standing is therefore a real but indirect consequence (it changes futures and
option terms), not an egg-price term.

## Phase/clock plumbing

The sale tool is phase `M/A/E` (markets.ts:915). The daily loop is the
canonical 4-phase tick (`src/farmbench/engine/tick.ts#runTick`), 1,460 ticks per
year (simulation.md:41-47). `advanceLayerProgramNight` is wired into the Night
passes (`src/farmbench/engine/labor-system.ts`, labor-system.ts:537-538), so
molt recovery occurs on the Night tick.

## Evidence

**Runtime-probed (`--seed 1`, this checkout):**

1. Dispatcher probe (`farmbench play --seed 1`):
   - `manage_poultry {action: register, herdId: H-001}` → `OK`
   - `create_housing {kind: freerange, capacityHead: 200, housingId: HSG-PROBE}`
     → `OK`, `capacityHead: 100`
   - `move_herd {herdId: H-001, housingId: HSG-PROBE}` → `OK`,
     `housing: range`, `shelterKind: open`
   - `manage_livestock {action: feed, inventoryLotId: L-002, quantityKg: 20}`
     → `OK`, batch `shellQualityPct: 100`
   - `manage_water {waterAction: thaw}` → `OK` (1,800 cents);
     `manage_water {}` → `WATER_EMPTY` with `enablingTool: manage_water_ops`
   - `day` → day 2; `manage_livestock {action: collect, product: eggs}` →
     `INSUFFICIENT_INVENTORY`; `sell_product {product: eggs, quantity: 12}` →
     `INSUFFICIENT_INVENTORY {availableQuantity: 0}`

   The probe proves the tool surface and housing/move wiring; it does not
   prove an egg sale because the opening flock's water reserve was empty and
   the probe did not run the water-ops repair loop.

2. Pure-helper probe: shell 100/96/80/60 → 1.0/0.96/0.8/0.6; stored B lot →
   0.6; housing free-range/pasture/confinement → 1.12/1.12/1.0;
   `RANGE_EGG_PREMIUM_PCT` = 0.1200000000000001.

**Committed-artifact:** `docs/reference/scripted-year-baseline.json` lens 19 is
byte-identical to lenses 18/20/21 (same hashes, `deltaCents: 55910`,
lines 1060-1093) and runs on seed 3, not 1.

**Not evidenced:** no fixed-seed 365-day run for this scenario shows shell
quality or the housing premium landing in cash. A full year was not run here
(operator compute constraint; the audit cites file/symbol evidence instead of
the test suite).

## Verdict

The egg sale loop is real end-to-end at the settlement layer: engine quote,
grade haircut, shell and housing stages, balanced ledger, cash/receivables, and
NAV. It is **ready-with-gaps**: the shell-quality edge the persona is built
around is close to cosmetic in one season, its inputs are cross-scoped, the
guide's per-kind premium is not honoured, and the committed counterfactual
proves nothing about eggs.

## Findings for this stage

- **F13 (Low):** egg-sale buyer standing is write-only for egg pricing; it only
  reaches futures/options terms.
- **F7 (Medium):** the only committed egg counterfactual is a corn sale on
  seed 3.

## Fixes

- F13: pass the resolved buyer standing into `settledLotPriceCents` for the egg
  outlet (or state in the guide that processor standing prices futures and
  options only).
- F7: see Stage 7.
