# Prompt: solar array (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: a `solar` energy site (900,000¢/acre capital, 120,000¢/acre revenue, 12 kW/acre, performance ratio 0.8)**. The question is whether **one solar array** is simulated end to end: conversion of a field into a metered site, generation from daily solar radiation and climate regime, the 40% contracted floor and 8¢/kWh settlement, the 50% grid-export share, decommission liability, NAV, observation and durability across a year.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md` — Diversified enterprises; Options and negotiation.
- `lat.md/weather.md` climate regimes — Solar radiation and regime multipliers.
- `lat.md/land-water.md` farm utilities — Grid export and power meter.
- `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md` — NAV, settlement and storm integration.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Diversification tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for solar array is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that converts one field to solar. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks the field is empty, pays capital and decommission, watches `solarMjToday`, settles the annual contract, sells exports and tracks site NAV. The array is capital and metered state, not a diversification strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for solar array

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these energy site-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and economics.** The technology is `solar` (a field-converted photovoltaic site). Verify `ENERGY_TECHNOLOGIES`/`ENERGY_ECONOMICS` (900,000¢/acre capital, 120,000¢/acre revenue) and `ENERGY_METER_PROFILES` (12 kW/acre, PR 0.8) load `solar`, that `MAX_ENERGY_SITES = 20` bounds the record set, and that `get_enterprise_status`/`get_power_status` expose it with state-derived values.

2. **Field conversion and structure.** Verify `convertFieldToEnergy` refuses a field with a live `cropStand` or another `energyUse`, posts the capital and the `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` liability, and creates a structure with the `energyUse` seam. Check the conversion is idempotent and a failed conversion posts nothing.

3. **Generation physics.** Verify `energyKwhForDay = capacityKw × performanceRatio × solarMj / 3.6` (12 kW/acre × 0.8 × solarMj / 3.6) and `energyCapacityFactor = clamp(condition/100, 0, 1)` reach a persisted meter, that integer kWh and cents are used, and that a caller cannot supply a kWh value at settlement.

4. **Weather dependence.** Verify the daily `solarMj` from `DailyWeather`, `CLEAR_SKY_SOLAR_MEAN_MJ`/`AMES_ANCHOR.solarMjPerM2PerDay = 15.3`, `energySeasonSolarMjTotal` and the regime multipliers (drought 1.15, wet 0.7, heat 1.1, cool 0.85) change generation deterministically for a fixed seed and are observable as `solarMjToday`.

5. **Contract settlement.** Verify `settleEnergyContracts` runs once per year: `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` and the catalog power tariff (`POWER_BUY_CENTS_PER_KWH = 8` via `catalogPowerPrices`) are published authorities, so prove them by forcing metered kWh below and above the floor and by checking that a second settlement in the same year returns `ALREADY_SETTLED` and pays nothing.

6. **Export meter and power.** Verify `ENERGY_GRID_EXPORT_SHARE = 0.5`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport` and `sell_power_export` post the same metered truth, that the payable/receivable books once, and that a caller cannot override the export share or price.

7. **NAV, decommission and resale.** Verify `DIVERSIFIED_RESALE_SHARE = 0.6`, the decommission liability and `energyCapacityFactor` reach `computeNav`/`computeDetailedNav` once, and that a converted field removes its crop NAV without double-counting the structure.

8. **Observation and alerts.** Verify `get_enterprise_status`, `get_power_status`, `buildObservation` and `solarMjToday` disclose condition, capacity, contracted floor, export share, settlement due day and the next enabling tool (`settle_energy_contracts`, `sell_power_export`).

9. **Failure modes and recovery.** Enumerate a field with a standing crop, the 20-site cap, insufficient cash, a duplicate settlement, a caller-supplied kWh, storm damage and a missing enabling tool. Verify each rejection is specific, non-destructive and recoverable without minting cash.

10. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year for `solar` through 900,000¢/acre capital, 10% decommission, generation by `solarMj`, the 40% contracted floor, the 50% export share and 8¢/kWh, then repeat a second year to prove condition, meter and settlement history persist and `assertStateInvariants` holds. Report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES`, `#ENERGY_ECONOMICS`, `#ENERGY_METER_PROFILES`, `#MAX_ENERGY_SITES`, `#convertFieldToEnergy` — that `solar` is a bounded, catalog-backed site with a real structure seam.
- `src/farmbench/engine/diversified-enterprises.ts#energyKwhForDay`, `#energyCapacityFactor`, `#energySeasonSolarMjTotal`, `#settleEnergyContracts` — that generation and annual settlement are deterministic and caller-proof.
- `src/farmbench/engine/weather.ts#DailyWeather`, `src/farmbench/engine/weather.ts` clear-sky curve and `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`, `src/farmbench/engine/observe-views.ts#solarMjToday` — that the weather signal reaches generation and observation.
- `src/farmbench/engine/power-system.ts#creditPowerExportMeter`, `#powerExportQuoteCents`, `#settlePowerExport`, `src/farmbench/tools/registry/diversification.ts` — that export and settlement tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that NAV, liability and cash survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `solar` site and its power/energy state. Audit fields, storms, lenders and the power grid only where an energy action directly depends on them. The optional power-continuity NAV bucket now has a live opt-in producer (`applyPowerAvailabilityBucket` derives `availabilityFactor` from power state); confirm it is priced only in that bucket and not double-credited. A standing energy claim that never settles is the finding this prompt exists to surface.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/energy/solar-array/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` and `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` are newly exported power-registration constants. `src/farmbench/engine/weather.ts#dailyWeather` and `src/farmbench/engine/weather.ts#REGIME_SOLAR_WIND` are exported weather authorities for generation and its regime multipliers.
Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/weather.ts`
Resolved (verified in current source; do not re-report as open):
- SO-01 is resolved: the decommission discharge seam releases the payable once and clears energyUse.
- EN-R1/EN-R2 are source-verified: the energy catalog, meter profiles, site cap and the conversion/settlement/export tools are exposed once.
Remaining caveat: SO-02 remains Low (NAV prices the structure's resale basis, not `energyCapacityFactor`), and the audit's Medium items remain source-visible: conversion accepts fields occupied by other enterprises, a staged conversion blocks the whole field, settlement is not pro-rated by ownership time and has no deadline alert, and the export meter can stand as a receivable with no settlement prompt. No runtime probe was performed.
