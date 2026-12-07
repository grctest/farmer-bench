# Findings and fixes - 54 net-metering farmer

Ranked Critical / High / Medium / Low. No Critical findings.

## High

### F54-1 - Prompt/audit premise is stale: a grid-export path exists

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `sell_power_export` / `settle_power_export` are registered (`tools/registry/diversification.ts:299-322`), settle from state (`engine/power-system.ts:598-719`) and are documented in `lat.md/machinery-labor.md:119`. The battery of benchmark lenses also maps `54-net-metering-farmer` to the `power availabilityFactor` seam rather than the export-credit seam (`runner/lifecycle-drivers-environmental.ts:609-646, 1475-1478`).
- **Why it matters:** an audit or scoring lens that assumes net metering is absent (or that measures availability instead of export credit) misreports readiness and can miss a real money path.
- **Exact fix:** update the prompt/design assumption and, in the runner, point the 54 lens at the export meter/credit (e.g. `exportCreditTotalCents` or `exportMeterKwh`) instead of `power availabilityFactor`.
- **Positive regression:** two arms with the same availability but different export meter balances must produce different lens outcomes when the lens is credited-vs-unmetered.
- **Negative regression:** both arms identical -> lens factor equal.

## Medium

### F54-2 - Export meter has no public generation source without an energy site

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** meter credited only by `settleEnergyContracts` (`engine/diversified-enterprises.ts:907-909`); `creditStandalonePowerSurplus` is advisory with no tool (`tools/registry/diversification.ts:545-551`; `engine/power-system.ts:566-572`).
- **Why it matters:** a power-aware farm that buys electricity but has no solar/wind site can never earn an export credit; the surplus path is a helper with no live caller.
- **Exact fix:** expose a public crediting tool for validated on-farm generation, or document that metered export requires an energy site and surface that prerequisite in `get_power_status`.
- **Positive regression:** generate surplus with no energy site and assert a tool credits the meter.
- **Negative regression:** no generated kWh -> meter stays zero and settlement returns `NO_POWER_EXPORT`.

### F54-3 - Electricity is buy-only in the catalog; no sale/credit counterpart

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `catalog/data/products/utility.json:5-16` has one `electricity` row and no sale fields; export lives only on the power meter.
- **Why it matters:** an agent holding purchased electricity cannot sell or credit it back through the normal lot outlet, which is a real asymmetry between the cost and value surfaces (even if net metering is a separate meter).
- **Exact Fix:** add an explicit sale/credit row or a documented power-sale outlet that consumes the electricity lot, or state clearly in `get_power_status` that only metered export pays.
- **Positive regression:** attempt to sell an electricity lot; assert a specific refusal or a credit path.
- **Negative regression:** other utility products are unaffected.

### F54-4 - Outage is economically inert without a power/automation seam

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `report_grid_outage` only writes power state (`tools/registry/operations.ts:783-819`); generator burn requires a usable generator (`engine/power-system.ts:342-381`); `powerAvailable` is true when there is no power seam (`:216-218`).
- **Why it matters:** an agent can declare an outage that has no consequence, so the outage stage is only partially real.
- **Exact fix:** require an installed generator or powered automation before an outage affects operations, and disclose the no-op case in the tool result (it partly does via `powerAvailable`).
- **Positive regression:** report an outage with a generator and automation; assert fuel burn and load shed.
- **Negative regression:** report an outage with no assets; assert a clear no-effect notice rather than silent success.

## Low

### F54-5 - Three different electricity prices coexist

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** catalog `electricity` base price 12 c/kWh (`utility.json:9`), `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`engine/water-rights.ts:88`), and `POWER_BUY_CENTS_PER_KWH = 8` for metered energy (`engine/power-system.ts:55`).
- **Why it matters:** an agent cannot reason about a single power price; meter settlement and input purchase disagree.
- **Exact fix:** derive the metered tariff from the catalog electricity row (or document why they differ).
- **Positive regression:** catalog price change flows to settlement.
- **Negative regression:** explicit catalog override wins over the fallback.
