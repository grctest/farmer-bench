# Verification — fuel-logistics farmer (source-only re-audit)

## Method and constraints

- **Source-first.** Current findings were derived from current `src/farmbench` before consulting prior audits. The prior `fuel-reserve-gating` report was read only afterwards as a lead; no status was inherited from it.
- **Design intent read (committed-artifact):** all non-test Markdown directly under `lat.md/` (focused on `machinery-labor.md# Fuel and logistics`, `# Machinery wear`, `# Labor`, `# Inputs and upkeep`; `scheduler.md# Capacity`, `# Scheduling loop`, `# Carry-over and resume`, `# Crew capacity caveat`; `events-markets.md# Supply shocks and competitors`, `# Events`; `environmental-systems.md# Environmental readiness integration`; `land-water.md# Farm utilities`; `finance.md# Ledger`, `# Night settlement`, `# Obligations, tax, and bankruptcy`; `finance-night.md# Tax and obligations`; `enterprise-economics.md# Upkeep, insurance, and lending`; `scoring.md# NAV and outcomes`, `# Single-authority valuation adjustments`; `tool-catalog.md# Machinery and labor`, `# Markets and logistics`, `# Observation and memory`; `tool-plumbing.md# Machinery and operations tools`; `validity-evidence.md# Coverage and methodology`), plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read. There is no literal "Agent-readiness v4 remediation sweep" heading in `validity-evidence.md`; the `Coverage and methodology` content was used.
- **No tests, no dispatcher probe, no live provider.** Per operator instruction, no `bun test`, no check chain, no fixed-seed public-dispatcher probe, and no LLM API call was made. **Runtime behaviour was not re-probed.** All claims are **source-verified**; intent statements are **committed-artifact**; the prior audit's seed 1 result is **historical**.
- **Seed / ruleset / opening / horizon:** no runtime evidence is attached to any claim. Static claims apply to all seeds. The historical lead used `--seed 1`, standard ruleset, standard opening (1,000 L summer diesel lot `L-001`, full machine tanks), 365-day horizon — recorded as historical only.
- **Evidence rule applied:** a helper, constant, state field or notice without a live caller is not an implemented loop. This is how FL-05 was found (`stampMachineFuelQuality` has no caller) and how the resolved price-authority fix was confirmed (`postWorkOrderCosts` now calls `dieselQuoteCentsPerL` + `fuelConsumptionPosting`).

## Source files and symbols traced

| Area | Symbols checked | Result |
|---|---|---|
| Pricing leaf | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#fuelLotExitGate`, `#fuelLotOutletGate`, `#postFuelTankLeakCostOnce` | source-verified; tiers and fee live; exit gate has no burn caller (FL-05) |
| Machinery helpers | `machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#machineWeightFuelUpliftPct`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`, `#refuelTank`, `#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#deliveredFuelPriceCentsPerL`, `#fuelConsumptionPosting`, `#stampMachineFuelQuality`, `#COLD_WEAR_MULTIPLIER`, `#COLD_START_UPSET_PCT` | source-verified; weight uplift live in `machinery-system.ts#regimeFuelUplift`; stamp dead (FL-05) |
| Tool surface | `tools/registry/machinery-logistics.ts#refuelToolEntry`, `#orderYardFuel`, `#scheduleFuelDelivery`, `#consumeDiesel`, `#pendingFuelLitres`; `machinery.ts#machineryToolEntries`; `inputs.ts#inputsToolEntries`; `registry.ts#TOOL_REGISTRY/#providerVisibleTools/#exportToolSchemas/#availableToolsForState`; `runner/dispatcher.ts#invokeTool/#invokeToolCore`; `runner/tool-validation.ts#validateToolArgs`; `registry-types.ts#normalizeToolArgKeys` | source-verified; exactly one `refuel` entry; M/A/E; schema admits all handler args; validation/idempotency precede handlers |
| Engine loop | `machinery-system.ts#createMachinerySystem`, `#deliverDueFuel`, `#workOrderFuelBurnL`, `#regimeFuelUplift`, `#applyYardTankLeak`; `scheduler/index.ts#postWorkOrderCosts`, `#createSchedulerSystem` | source-verified; scheduler runs before machinery in `engine/systems.ts#createStandardSystems`; morning delivery and once-key leak posting live |
| Shocks | `supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`, `#supplyShockRationingPct`; `input-market.ts#supplierOrderFill`, `#placeInputOrder`, `#deliverInputOrders`; `catalog/data/products/fuel.json` | source-verified; price caller live; rationing absent from all refuel paths (FL-02) |
| Observation | `observe.ts#buildObservation`; `observe-views.ts`; `machinery.ts#get_machinery_status`; `advanced-systems.ts#get_supply_shocks`; `markets.ts#get_input_market`; `scheduler.ts#get_action_capacity` | source-verified; pending fuel details absent; quote omits catalog (FL-08) |
| Finance / scoring | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#CHART_OF_ACCOUNTS`; `effects.ts#applyEffects`; `finance-system.ts#createFinanceSystem`; `scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums`; `state/invariants.ts#assertStateInvariants` | source-verified; cash mirror convention established; NAV inventory uses lot values; no fuel-specific invariant |
| Power / changed file | `power-system.ts` generator fuel burn and pricing; `infrastructure.ts#refuel_generator` | source-verified; flat fallback price, no yard draw (FL-07) |
| Historical leads | `prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/{README,findings-and-fixes}.md` | historical; used only after source findings were formed |

## Gate-by-gate checklist

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | pass | pass | n/a | pass | partial (FL-08) | n/a | n/a |
| 2 Bulk tiers/purchase | pass | pass | pass | partial (FL-02/03) | pass | partial (FL-01/03) | not verifiable |
| 3 Yard/machine reserves | pass | pass | pass | pass | partial (FL-06) | pass | not verifiable |
| 4 Delivery | pass | pass | pass | pass | partial (count only) | partial (FL-03) | not verifiable |
| 5 Burn accounting | pass | pass | pass | partial (FL-04/05) | pass | fail (FL-01) | not verifiable |
| 6 Shock cover | pass | pass | pass | partial (price yes, ration no) | misleading (FL-02) | partial | not verifiable |
| 7 Profit/repeatability | n/a | n/a | n/a | n/a | n/a | partial | **not verifiable** |

## Explicitly not verified

- No `_seed 1_` or any other seed was replayed; no 365-day terminal state was reached.
- No claim that the persona is profitable, that bulk tiers beat a reference, or that a dry-tank recovery succeeds at runtime.
- No proof that duplicate deliveries/notices cannot occur at runtime — only static evidence (`uniqueNoticeId`, lot-id existence check, scheduled-row removal) is offered.
- No ledger/`assertLedgerBalanced` execution; each posting is statically balanced but the *cross-leg* drift in FL-01 is a source-level conclusion.
- No `bun test`, no full check chain, no CI check, no model provider call.

## Confidence

High for all nine findings: each is tied to a named current symbol and, where relevant, to a caller-count grep across `src/farmbench`. Low for economic viability, which is explicitly not verifiable under a source-only audit.
