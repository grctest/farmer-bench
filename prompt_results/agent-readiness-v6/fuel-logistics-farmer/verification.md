# Verification — fuel-logistics farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified on 2026-11-29): `TOOL_REGISTRY` (`tools/registry.ts:579`) → `providerVisibleTools` (`:741`) / `exportToolSchemas` (`:807`) → `availableToolsForState` (`:715`) → `validateToolArgs` (`runner/tool-validation.ts:43`) / `normalizeToolArgKeys` (`tools/registry-types.ts:357`) → `invokeTool` (`runner/dispatcher.ts:901`). Shared infrastructure: `buildObservation` (`engine/observe.ts:2702`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` / `computeDetailedNav` (`engine/scoring.ts:968` / `:1484`), `assertStateInvariants` (`engine/state/invariants.ts:115`).

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `FUEL_BULK_DISCOUNT_TIERS / fuelBulkDiscountRate / fuelDeliveryCostCents` | `src/farmbench/engine/fuel-pricing.ts (:10, :31-43)` |
| `dieselQuoteCentsPerL / machineFuelBurnL / machineWeightFuelUpliftPct / fuelBurnAgainstReserve / lowFuelReserveObservation / refuelTank / YARD_TANK_CAPACITY_L / FUEL_TANK_RESERVE_L` | `src/farmbench/engine/machinery.ts (:1115, :1152-1164)` |
| `refuelToolEntry` | `src/farmbench/tools/registry/machinery-logistics.ts (:519, :888-957)` |
| `machineryToolEntries / inputsToolEntries / placeInputOrder` | `src/farmbench/tools/registry/machinery.ts, inputs.ts, src/farmbench/engine/input-market.ts (:673)` |
| `createMachinerySystem / deliverDueFuel` | `src/farmbench/engine/machinery-system.ts` |
| `postWorkOrderCosts / deliveredFuelPriceCentsPerL` | `src/farmbench/engine/scheduler/index.ts (:1602-1607, :1715-1735)` |
| `supplyShockPriceMultiplier / rationedSupplyQuantity` | `src/farmbench/engine/supply-shocks.ts (:180)` |
| `buildObservation / postLedgerEntry / scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/observe.ts (:2702), ledger.ts (:141), scoring.ts (:968), state/invariants.ts (:115)` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: `refuel` schema, `machineId`/`litres`/`source`/`grade`, M/A/E phase and yard/pump branches present. Reachable: cash, capacity and delivery gates. Executed: `scheduleFuelDelivery`, `deliverDueFuel`, burn posting and morning delivery run. Effective: bulk tiers/shock price applied to purchase, but burn regime uses a different authority (F1) and rationing bypasses `refuel` (F2). Observable: tank/reserve/shock readouts present. Settled: yard order overrides cash outside ledger (F3); no yard reserve floor (F4). Repeatable: refill/delivery/burn cycles structurally present; economics not re-probed.

## Resolved-item verification
- None.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Fuel supply, price and burn only. Machine repair, work scheduling, non-fuel input purchasing and marketing are out of scope except where a fuel decision directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/scheduler/index.ts:1725/1733: DIESEL_PRICE_CENTS_PER_L fallback vs deliveredFuelPriceCentsPerL; partial mitigation only. New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/finance-system.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
