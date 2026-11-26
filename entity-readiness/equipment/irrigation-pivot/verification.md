# Verification record — irrigation pivot

## Method boundary

Fixed persona for all reasoning: seed **3**, ruleset **`standard`**, opening **`standard`** (`CANONICAL_OPENING_ID`), 365-day / 4-phase horizon (`DAYS_PER_CROP_YEAR = 365`, `TICKS_PER_CROP_YEAR = 1460`). **No dispatcher probe was run** (not authorized); no `bun test`, no full `bun run check`, no live provider, no network. Findings were formed from `src/farmbench/**` before consulting any prior audit; earlier audits were not used to establish status. Prior reports were only read once for output **format**.

Claim labels used: **source-verified** (direct read of current source/docs), **committed-artifact** (dated repository artifact, not proof of today's runtime), **runtime-probed** (none in this audit), **historical** (none used for status).

## Read set (complete)

Required docs: root `README.md`, `CHANGELOG.md`, and every non-test Markdown directly under `lat.md/` that the prompt names or that the current map points to, including `machinery-labor.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `land-water.md`, `weather.md`, `crop-operations.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded from status.

Source files read in full or in the cited ranges: `catalog/data/equipment.json`, `catalog/equipment.ts`, `catalog/economics.ts`, `catalog/data/crops/corn.json`, `catalog/data/parcels.json`; `engine/equipment-acquisition.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/calibration.ts`, `engine/fuel-pricing.ts`, `engine/water-rights.ts`, `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/agronomy-charges.ts`, `engine/yield.ts`, `engine/crop-completion.ts`, `engine/scheduler/index.ts`, `engine/tick.ts`, `engine/ledger.ts` (via referenced symbols), `engine/scoring.ts`, `engine/finance.ts` (`issueTermLoan`), `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `engine/state/land-state.ts`, `engine/observe-alerts.ts`, `engine/transaction-friction.ts`; `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `tools/tool-codes.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`; `tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `field-work.ts`, `infrastructure.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`. `lat.md/*.md` non-test files not named above were not needed for status and were not used.

## Trace verification checklist

| Check | Result | Evidence |
|---|---|---|
| `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` | Pass | `tools/registry.ts:380-429,520-522,586-604`; no placeholder among pivot tools |
| Duplicate registrations | Pass | `TOOL_BY_NAME` throws on duplicate (`registry.ts:432-441`); `refuelToolEntry`/`layUpToolEntry`/`calibrateToolEntry`/`auctionToolEntries`/`repairToolEntries` each spread once (`registry/machinery.ts:634-635,679,841,1506-1507`) |
| `availableToolsForState` | Pass | `registry.ts:498-517`; machinery/field-work tools phase-gated, no hidden state gate for the pivot |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | Pass | `runner/tool-validation.ts:39-71`; `registry-types.ts:276-...`; `dispatcher.ts:798-869,1169-1179,1384-1389` |
| Schema parity | Pass with one gap | Per-tool keys in `input-schema-fallbacks.json#tools.*` + `COMMON_TOOL_ARG_KEYS`; only `irrigate_field` omits `growthStage`/`uniformityPct` (IP-08) |
| Caller-controlled economics | Pass | Prices/costs state-derived: `dieselQuoteCentsPerL` (`machinery.ts:843-874`), `auctionRealisedGrossCents`/`auctionSettlement` (`:1195-1318`), `repairQuoteCents` (`:585-597`), `applyIrrigateCompletion` energy (`:1026-1036`); `reservePriceCents` is a seller gate, not a price feed |
| Units / integers | Pass | `litres` must be safe integer (`machinery-logistics.ts:194-197`), `mm ∈ (0,100]` (`registry-work-orders.ts:1220-1235`), cents via `Math.round`/safe-integer checks (`core/money.ts`, `water-rights.ts:449-453`) |
| ID uniqueness | Pass except financed re-buy | Machine ids via `nextMachineId` (`registry/machinery.ts:82-90`) and invariant (`invariants.ts:795-803`); notice ids via `uniqueNoticeId`; **IP-10** for recycled loan ids |
| Phase / horizon | Pass | `phase:'M/A/E'` mutations, `*` status; `end_phase` horizon guard (`dispatcher.ts:1198-1223`); winterisation deadline day 280 visible |
| Tick persistence | Pass | `runTick` advances phase, runs systems, asserts invariants (`tick.ts:80-106`); `MachineState` hours/condition/service/lay-up persist across years |
| Rollback / rejection | Pass | Handlers return `state` unchanged on rejection; dispatcher classifies throws without aborting (`dispatcher.ts:1390-1407`, `tool-codes.ts:684-697`) |

## Caller search for every named helper (source-verified)

Live callers found: `parseEquipmentCatalog`/`EQUIPMENT_OPERATIONS`/`validateMachine` (catalog load); `buyMachine`/`leaseMachineCostCents`/`sellMachine` (machinery tools); `applyMachineWear`/`weatherWearMultiplier`/`breakdownHazard`/`machineGrounded`/`GROUNDED_CONDITION`/`machineFuelBurnL`/`machineHoursUntilService`/`machineMaintenanceCostCents`/`checkMachineConfigure`/`coldStartFailureRisk`/`machineColdExposureLossPct`/`repairDowntimeDays`/`repairQuoteCents`/`repairNetNavCents`/`resaleValueAtCondition`/`realisticResaleValueCents`/`auctionRealisedGrossCents`/`auctionSettlement`/`dieselQuoteCentsPerL` (machinery engine/system/tools); `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` (calibration tool + Night); `createMachinerySystem`/`applyMachineLayUp`/`runScheduledMaintenance`/`MACHINE_LAY_UP_COST_CENTS` (Night pass + lay-up tool); `buildObservation` (observation); `runTick`; `postLedgerEntry`; `scoreFarmRun`; `assertStateInvariants`.

**No live caller:** `applyBurstToField` (`engine/water-rights.ts:650-659`) — the only writer of `field.burstUntilDay`. This makes the `PIPE_BURST_ACTIVE` gate dead (IP-02). Also advisory-only with no mutation: `irrigationWindowAdvice` (`water-rights.ts:501-513`) and `setupHint` in `get_machinery_status`.

## Claim-label ledger (material claims)

| Claim | Label |
|---|---|
| Catalog row `irrigation_pivot`, T2, 12,000,000¢, 28-day lead, null used/lease, capabilities | source-verified (`equipment.json:437-462`) |
| `USED_UNAVAILABLE` / `LEASE_UNAVAILABLE` enforced by handlers | source-verified (`registry/machinery.ts:335-341,705-712`) |
| Irrigation work order changes persisted field water; no run ⇒ no water/yield credit | source-verified (`water-rights.ts:905-1144`, `agronomy.ts:1238-1300`) |
| Wear/hazard/fuel/repair/auction formulas match prompt | source-verified (`machinery.ts`, `machinery-system.ts`) |
| Capabilities, installed-field identity, irrigation calibration, burst physical gate are dead/cosmetic | source-verified (IP-01/02/03/04) |
| Seed-3 profitable whole-farm reference (+431,722¢) | committed-artifact (`README.md:3`), not runtime-probed |
| CHANGELOG claim that burst pipes physically gate irrigation until repair | committed-artifact (`CHANGELOG.md:15`) contradicted by current source |
| Source-derived capital-loss / yield-ceiling bound | source-verified arithmetic; **not** a runtime result |
| Any dispatcher call actually succeeding on a 365-day run | **not re-probed / not established** |

## Overall result

Overall **Partially functional** · Technical **Partially supported** · Economic **Not verifiable**. Counts: Critical 1 (IP-10), High 3 (IP-01/02/03), Medium 5 (IP-04/05/06/07/09), Low 1 (IP-08). No source file, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
