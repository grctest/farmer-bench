# 82 / Stage 2 — Bulk tiers and purchase

Public paths: `refuel` (no `machineId` = yard order, with `machineId` =
machine fill, `source:'pump'` = elevator), and `order_input` for diesel.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Exposed | `refuelToolEntry` `tools/registry/machinery-logistics.ts:755-1079`, domain `machinery`, phase `M/A/E`, no `inputSchema`/`available`/`prerequisite` on the entry → generated closed schema (`tools/registry.ts:261-275,614-636`); `order_input` `tools/registry/inputs.ts:154-165` hand schema via `inputActionSchema` | source-verified | Pass (generated schema admits `litres/machineId/source/grade`; no required-args entry for `refuel`, handler validates) |
| Executed | Handler validates safe-integer `litres>0`, `source∈{yard,pump}`, `grade∈{summer,winter}` (`machinery-logistics.ts:764-786`); dispatcher `validateToolArgs` `runner/tool-validation.ts:106-157`, `normalizeToolArgKeys` `tools/registry-types.ts:358` (symbol-verified) | source-verified | Pass |
| Price authority (refuel) | `dieselQuoteCentsPerL` `engine/machinery.ts:1329-1360`: catalog base → `activeSupplyShocks` → `supplyShockPriceMultiplier` → macro (`macroAdjustedUnitPriceCents`). Yard cost `fuelDeliveryCostCents` `engine/fuel-pricing.ts:42-55`: `litres*(max(120,quote)+15)` minus tier. Tiers `FUEL_BULK_DISCOUNT_TIERS` `:15-18` (1000L→5%, 500L→2%), `fuelBulkDiscountRate` `:26-34` | source-verified | Pass for refuel path |
| Price authority (order_input) | `placeInputOrder` `engine/input-market.ts:578-999`: supplier bulk tiers, standing multiplier `:782-785`, strike/price-shock draws `:689-709,762-779`, supplier lead days `:637-642`, **no 15c/L delivery fee, no yard-capacity check** | source-verified | **Fail — F3** |
| Caller price | Handler never reads a caller price; `CALLER_ATTESTATION_ARG_KEYS` includes `priceCents` etc. (`runner/tool-validation.ts:66-84`) | source-verified | Pass (caller quote cannot set price) |

## Defects in this stage

- **F3 (Medium): two diesel purchase authorities.** `order_input(product='diesel')`
  and yard `refuel` price the same litres differently: different tier tables
  (supplier `bulk_discounts` vs 500/1000L fuel tiers), delivery fee present
  only on `refuel`, lead time supplier-dependent vs next-morning, and
  `placeInputOrder` never checks the 2,000L yard capacity that
  `orderYardFuel` enforces (`machinery-logistics.ts:1263`). An agent can
  legitimately get a lower diesel quote through `order_input` while silently
  overfilling the yard. Canonical-price parity claimed for `refuel` vs
  `placeInputOrder` in `dieselQuoteCentsPerL` doc-comments
  (`engine/machinery.ts:1317-1328`) does not hold at the fee/tier/capacity
  legs. Fix in findings-and-fixes.
- Pump branch: `fill*(dieselQuote+20)` (`machinery-logistics.ts:857-859`,
  premium `engine/machinery.ts:1295`). No bulk tier on pump — intended.

## Stage verdict: Partial

`refuel` purchase is exposed, validated, and single-priced; the parallel
`order_input` diesel path is a second, divergent authority (F3).
