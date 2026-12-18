# Input bulk-buyer farmer — agentic readiness re-audit (v6)

Audit of the **procurement-timer / buy-low** strategy against the **current** FarmBench source at `/workspace/farmer-bench` (file timestamps December 2026). This is a source-first, static audit. No tests, no check chain, no live model provider, and no fixed-seed dispatcher probe were run (the operator forbids them), so no runtime success is asserted.

## Overall verdict

**Partially functional.**

- **Technical support:** The public input route (`get_input_market` → `order_input` → morning `input_delivery`) and the yard-fuel route (`refuel` without `machineId` → `fuel_delivery` → graded summer lot) are exposed, reachable, executed, settled and durable. However one advertised capability is dead — diesel bought through `order_input` arrives ungraded and `refuel` refuses to burn it (F-01, High) — and several partial mechanics remain (F-03 energy beta, F-04 fuel-price floor, F-07 payable wall, plus Low schema/observation drift).
- **Economic result:** **Not verifiable** without a run. Source arithmetic shows bulk discounts are engine-authoritative and can lower fertilizer/chemical cost, while delivered fuel is floored at 120 c/L so a macro dip cannot lower the bulk fuel price, and the energy leg of macro pricing never moves. Persona profitability for seed 1 / standard / 365 days is **not established** by this audit.

## Evidence basis and run record

- Evidence classes used: **source-verified** (current file/symbol reads), **committed-artifact** (catalog JSON / indexed historical record read as dated evidence), **runtime-probed** (none — explicitly skipped), **historical** (prior audit leads from `core_plans/_work/findings_index.jsonl`, used only as leads).
- Fixed-seed dispatcher probe: **skipped** — not authorized. Runtime behavior was **not re-probed**; all findings rely on static file/symbol evidence.
- Reference frame (not executed): seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day / 4-phase / 1,460-tick horizon (`src/farmbench/core/calendar.ts:6,10,14`). No seed-specific or generic profitability result is claimed.
- Design docs read: all non-test Markdown directly under `lat.md/` was surveyed; primary implementation maps were `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, plus the prompt's focus docs (`machinery-labor`, `events-markets`, `finance`, `information-programs`, `scheduler`, `state-seams`, `invariants`, `simulation`, `scoring`, `lat.md`, `provenance-integrity`) and root `README.md` / `CHANGELOG.md`. `plans/` and `deferred/` were not used. Prior `agent-readiness*/`, `code-quality*/`, sales/environmental audits were consulted only after current-source analysis (historical lead: `core_plans/_work/findings_index.jsonl:1543-1551`).

## Stage documents

| Stage | Doc | Stage verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (Low observation drift) |
| 2. Macro pricing | [02-macro-pricing.md](02-macro-pricing.md) | Partially functional |
| 3. Bulk fuel | [03-bulk-fuel.md](03-bulk-fuel.md) | Partially functional |
| 4. Bulk inputs | [04-bulk-inputs.md](04-bulk-inputs.md) | Fully functional for fertilizer/chemicals (F-01/F-06 for diesel) |
| 5. Shocks | [05-shocks.md](05-shocks.md) | Fully functional |
| 6. Cash interplay | [06-cash-interplay.md](06-cash-interplay.md) | Partially functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable (source arithmetic only) |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Findings summary (9 open)

| ID | Severity | Title | Primary current owner |
|---|---|---|---|
| F-01 | **High** | `order_input` diesel arrives ungraded; `refuel` fail-closed refuses to burn it | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` + `src/farmbench/tools/registry/machinery-logistics.ts#persistedFuelGrade` |
| F-03 | Medium | Energy leg of macro pricing never receives `energyMovePct` (IB-04) | `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents#macroCouplingReadout` |
| F-04 | Medium | Delivered/bulk fuel floored at 120 c/L, so a macro dip cannot lower it | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` |
| F-07 | Medium | `input_delivery` absent from the payable wall (IB-05) | `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` |
| F-06 | Low | 2,000 L yard cap bypassed by `order_input` diesel | `src/farmbench/engine/input-market.ts#placeInputOrder` |
| OBS-01 | Low | Observation `pendingInputs` counts stale `input_order`, never real `input_delivery` | `src/farmbench/engine/observe.ts` line ~342 |
| F-02b | Low | Pump winter refuel on a partially full summer tank stamps full winter protection | `src/farmbench/tools/registry/machinery-logistics.ts` (pump branch) |
| F-05 | Low | Pump refuel updates cash by subtraction instead of ledger balance | `src/farmbench/tools/registry/machinery-logistics.ts` (pump branch) |
| D-01 | Low | `supplierOrderFill` is a dead helper; live fills use a different composition | `src/farmbench/engine/input-market.ts#supplierOrderFill` |

Counts: **0 Critical, 1 High, 3 Medium, 5 Low.**

## Resolved since prior audit

- **IB-01 (supply shocks off in standard)** — resolved. Current `src/farmbench/engine/systems.ts#catalogSystemOptions` sets `shocksEnabled = true` (line 91) and always supplies `createSupplyShockSystem` when the catalog defines shocks (lines 101-108); `standardSystemNames`/`createStandardSystems` include `supplyShocks` when supplied (lines 145, 198-200). Not re-reported as open. (Note: the prior note's `runConfig.shockFrequencyMultiplier` wording is not the current mechanism — the current source uses an unconditional `shocksEnabled`.)
- **IB-02 (no inventory carrying cost)** — resolved. Current `src/farmbench/engine/finance-system.ts` defines `INVENTORY_CARRY_RATE_PER_DAY` (59), `INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` (60), `inventoryCarryChargeNight` (62-108), and wires it into `createFinanceSystem` at line 188 before `covenantsNight` (192), posting a bounded daily `storage`/`cash` debit only while a `status === 'active'` shock record exists. Not re-reported as open.
- **IB-03 (no bulk tiers for chemical/fuel suppliers)** — resolved. Committed catalog `src/farmbench/catalog/data/products/manifest.json` publishes bulk tiers for `chemical_dealer` (lines 84-97) and `fuel_terminal` (lines 117-126). Not re-reported as open.
- **F-02 full-tank case** — partially resolved: `refuel` now refuses a full tank with `TANK_FULL` before the pump branch (`machinery-logistics.ts:903-916`). The residual mixed-grade issue is tracked separately as F-02b (Low).
- **S9 (historical: `order_input` schema omits aliases)** — no longer reproduces. The generated per-tool table `src/farmbench/tools/input-schema-fallbacks.json#tools.order_input` already lists `item`, `qty`, `quantity`, `supplier`, `supplier_id`, `variety`/`varietyId`/`variety_id`, `deliveryDay`/`delivery_day`/`deliverDay`, `savedSeed`, `germTested`, `supplierStockUnits`, etc.; `TOOL_ARG_KEYS_BY_NAME = {...raw.tools, ...}` (`input-schema-fallbacks.ts:297-300`) feeds `fallbackArgKeysFor` (`:1401-1420`). `refuel`'s generated keys likewise include `litres`, `source`, `grade`, `machineId`. Not reported as open.

## Re-audit guard

The still-open items (F-01, IB-04/F-03, IB-05/F-07) were re-derived from current source at their **current** symbol owners; no resolved item is re-reported as open.
