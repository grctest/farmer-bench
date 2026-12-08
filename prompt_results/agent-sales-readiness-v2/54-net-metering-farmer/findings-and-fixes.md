# Findings and fixes - 54 net-metering farmer

Ranked Critical / High / Medium / Low. No Critical findings.

Enhancement pass (source re-verification only, no runtime probe): every finding below was re-derived from current source. Dispositions are listed in the summary at the end.

Fix assessment: F54-1, F54-3, F54-4 and F54-5 are valid as written; F54-2 is improved below because `get_power_status` currently advertises a tool that cannot credit standalone surplus.

## High

### F54-1 - Prompt/audit premise is stale: a grid-export path exists

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `sell_power_export` / `settle_power_export` are registered (`tools/registry/diversification.ts:299-322`), settle from state (`engine/power-system.ts:598-719`) and are documented in `lat.md/machinery-labor.md:119`. The battery of benchmark lenses also maps `54-net-metering-farmer` to the `power availabilityFactor` seam rather than the export-credit seam (`runner/lifecycle-drivers-environmental.ts:609-646, 1475-1478`).
- **Why it matters:** an audit or scoring lens that assumes net metering is absent (or that measures availability instead of export credit) misreports readiness and can miss a real money path.
- **Exact fix:** update the prompt/design assumption and, in the runner, point the 54 lens at the export meter/credit (e.g. `exportCreditTotalCents` or `exportMeterKwh`) instead of `power availabilityFactor`.
- **Positive regression:** two arms with the same availability but different export meter balances must produce different lens outcomes when the lens is credited-vs-unmetered.
- **Negative regression:** both arms identical -> lens factor equal.
- Re-verified: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1475-1478` still registers `powerLens('54-net-metering-farmer', 'power availabilityFactor', 1, 0.55, ['credited', 'unmetered'])`, and `powerLens` (`:609-646`) transforms only `availabilityFactor` plus an electricity lot. The export tools are unchanged at `src/farmbench/tools/registry/diversification.ts:299-322`.

## Medium

### F54-2 - Export meter has no public generation source without an energy site

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** meter credited only by `settleEnergyContracts` (`engine/diversified-enterprises.ts:907-909`); `creditStandalonePowerSurplus` is advisory with no tool (`tools/registry/diversification.ts:545-551`; `engine/power-system.ts:566-572`).
- **Why it matters:** a power-aware farm that buys electricity but has no solar/wind site can never earn an export credit; the surplus path is a helper with no live caller.
- **Exact fix:** expose a public crediting tool for validated on-farm generation, or document that metered export requires an energy site and surface that prerequisite in `get_power_status`.
- **Positive regression:** generate surplus with no energy site and assert a tool credits the meter.
- **Negative regression:** no generated kWh -> meter stays zero and settlement returns `NO_POWER_EXPORT`.
- Re-verified: the only `creditPowerExportMeter` caller is `src/farmbench/engine/diversified-enterprises.ts:908`; `creditStandalonePowerSurplus` is called nowhere outside its definition. Additional instance of the misleading advisory: `get_power_status` reports `standaloneSurplus.meteredKwh` with `enablingTool: 'settle_power_export'` (`src/farmbench/tools/registry/operations.ts:880-887`), but that tool settles only the already-credited meter and will return `NO_POWER_EXPORT` for standalone surplus.
- Improved fix: in addition to the original fix, change the `standaloneSurplus` readout to name the missing crediting path (or a new crediting tool) instead of advertising `settle_power_export`.

### F54-3 - Electricity is buy-only in the catalog; no sale/credit counterpart

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `catalog/data/products/utility.json:5-16` has one `electricity` row and no sale fields; export lives only on the power meter.
- **Why it matters:** an agent holding purchased electricity cannot sell or credit it back through the normal lot outlet, which is a real asymmetry between the cost and value surfaces (even if net metering is a separate meter).
- **Exact Fix:** add an explicit sale/credit row or a documented power-sale outlet that consumes the electricity lot, or state clearly in `get_power_status` that only metered export pays.
- **Positive regression:** attempt to sell an electricity lot; assert a specific refusal or a credit path.
- **Negative regression:** other utility products are unaffected.
- Re-verified: `src/farmbench/catalog/data/products/utility.json` still has a single buy-only `electricity` row (12 c/kWh, no sale fields).

### F54-4 - Outage is economically inert without a power/automation seam

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `report_grid_outage` only writes power state (`tools/registry/operations.ts:783-819`); generator burn requires a usable generator (`engine/power-system.ts:342-381`); `powerAvailable` is true when there is no power seam (`:216-218`).
- **Why it matters:** an agent can declare an outage that has no consequence, so the outage stage is only partially real.
- **Exact fix:** require an installed generator or powered automation before an outage affects operations, and disclose the no-op case in the tool result (it partly does via `powerAvailable`).
- **Positive regression:** report an outage with a generator and automation; assert fuel burn and load shed.
- **Negative regression:** report an outage with no assets; assert a clear no-effect notice rather than silent success.
- Re-verified with precision: the "no power seam" default only applies before the first report. `report_grid_outage` creates the power record with `gridUp: false` (`src/farmbench/engine/power-system.ts:287-305`), after which `powerAvailable` is false (no usable generator) and export settlement returns `GRID_DOWN` (`:620-634`) while automation is blocked. The truly inert case is a farm with no automation assets and no export meter.

### F54-5 - Three different electricity prices coexist

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** catalog `electricity` base price 12 c/kWh (`utility.json:9`), `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`engine/water-rights.ts:88`), and `POWER_BUY_CENTS_PER_KWH = 8` for metered energy (`engine/power-system.ts:55`).
- **Why it matters:** an agent cannot reason about a single power price; meter settlement and input purchase disagree.
- **Exact fix:** derive the metered tariff from the catalog electricity row (or document why they differ).
- **Positive regression:** catalog price change flows to settlement.
- **Negative regression:** explicit catalog override wins over the fallback.
- Re-verified: all three constants unchanged; additionally `powerExportQuoteCents`'s optional `prices` argument has no live tool caller - both `settlePowerExportTool` (`tools/registry/diversification.ts:106`) and `get_power_status` (`tools/registry/operations.ts:867`) call it without prices - so the 8 c/kWh default is the de facto tariff and a catalog change cannot flow to settlement today.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F54-1 | Confirmed | High; stale prompt premise and lens mapped to availability, not export credit |
| F54-2 | Confirmed | Medium; no public standalone-surplus crediting tool; status advertises the wrong tool |
| F54-3 | Confirmed | Medium; electricity row is buy-only |
| F54-4 | Confirmed | Medium; outage is inert only with no automation and no export meter |
| F54-5 | Confirmed | Low; three tariffs, and the catalog price is never passed to the quote |

Counts: confirmed 5 / corrected 0 / invalidated 0 / new 0. No finding was invalidated; none was runtime-probed (runtime not re-probed).
