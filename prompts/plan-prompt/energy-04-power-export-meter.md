# Prompt: power export meter (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the power export meter (`POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8`, `ENERGY_GRID_EXPORT_SHARE = 0.5`)**. This is not a solar or wind site, a field conversion or an energy strategy. The question is whether **one export meter** is simulated end to end: how metered kWh from an existing solar/wind site becomes a 50% export share, how `powerExportQuoteCents` prices it at the buy tariff, how `creditPowerExportMeter` and `settlePowerExport` post cash once, how `sell_power_export` settles without a caller-supplied kWh figure, and how the agent observes the balance and the enabling tool.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md` — Diversified enterprises; the 40% contracted floor and 8¢/kWh buy price.
- `lat.md/land-water.md` — Farm utilities: the grid, the export meter and `creditPowerExportMeter`.
- `lat.md/weather.md` — Solar radiation and wind multipliers as the upstream source of metered kWh.
- `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md` — NAV, settlement and storm-outage integration.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Diversification and power tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for the export meter is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with surplus power from an existing solar or wind site. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the meter, applies the 50% export share and 8¢/kWh price, settles the export once through `sell_power_export`/`settle_power_export`, and verifies the receivable and observation. The meter is financial state, not an energy strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the power export meter

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these export-meter-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and metering authority.** There is no `power export` field-conversion site: `ENERGY_TECHNOLOGIES` is only `['solar','wind']`. Verify `POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8`, `ENERGY_GRID_EXPORT_SHARE = 0.5`, `creditPowerExportMeter`, `powerExportQuoteCents` and `settlePowerExport` in `power-system.ts`, and that `get_power_status`/`get_enterprise_status` expose the metered balance from state. Treat any claim that the meter is a purchasable asset or a converted field as the finding.

2. **Meter crediting from an upstream site.** Verify `creditPowerExportMeter` is called by `settleEnergyContracts` for solar/wind with the metered kWh share, that the same kWh cannot be credited twice, and that a caller cannot supply a kWh or a share value through the tool. The meter must consume the site's persisted settlement, not a label.

3. **Quote and price authority.** Verify `powerExportQuoteCents` prices the metered share at the 8¢/kWh buy tariff from state, with integer kWh and cents, and that `sell_power_export`/`settle_power_export` ignore any caller-supplied price. Force a below-floor and an above-floor metered season to check the quote is derived, not fixed.

4. **Settlement and once-only posting.** Verify `settlePowerExport` posts cash or a receivable once, returns a specific rejection on a duplicate settlement, and honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` where the export proceeds are encumbered. A second call must not pay again.

5. **Enabling tools and phase gates.** Verify the agent can reach `sell_power_export`/`settle_power_export` only when a metered balance exists and the correct phase is open, with `availableToolsForState` exposing the next enabling tool (`settle_energy_contracts` first) and a specific non-destructive code otherwise.

6. **Outage and grid interaction.** Verify `reportGridOutage`, `powerAvailable`, `advancePowerNight` and `stormOutageDays` change whether export is possible during a storm; a grid-down meter must not mint export cash, and the agent must see the outage and the next enabling tool.

7. **Observation and alerts.** Verify `get_power_status`, `get_enterprise_status`, `buildObservation` and the power alerts disclose the metered kWh, export share, price, receivable and settlement due date, and that a hidden balance is reported as agent friction.

8. **Failure modes and recovery.** Enumerate no meter, a caller-supplied kWh, a duplicate settlement, a caller-supplied price, a grid outage, a lien-blocked payout and a missing enabling tool. Verify each rejection is specific, non-destructive and recoverable without minting cash.

9. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day export season from metered kWh × 0.5 × 8¢/kWh against the posted cash, repeat a second year to prove the meter and settlement history persist, and confirm that the optional `extendedSystems.power.availabilityFactor` NAV bucket is priced only in its opt-in bucket rather than silently credited. Report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH`, `#POWER_BUY_CENTS_PER_KWH`, `#creditPowerExportMeter`, `#powerExportQuoteCents`, `#settlePowerExport` — that the meter is priced and caller-proof.
- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE`, `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#settleEnergyContracts` — that metered kWh comes from a real site settlement and the floor is an internal constant proved by counterfactual.
- `src/farmbench/engine/power-system.ts#reportGridOutage`, `#powerAvailable`, `#advancePowerNight`, `#stormOutageDays` — that outages gate export rather than only publishing a notice.
- `src/farmbench/tools/registry/diversification.ts` — that `settle_energy_contracts`, `sell_power_export` and `settle_power_export` are each exposed once with complete schemas and phase gates.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the meter, receivable and cash survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the export meter and its cash flow. Audit energy sites, storms and the grid only where a metering action directly depends on them; do not audit field conversion or site generation except as the upstream source of metered kWh. The power-continuity NAV bucket is documented as having no producer; confirm that before crediting it. A standing export claim that never settles is the finding this prompt exists to surface.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/energy/power-export-meter/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` and `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` are newly exported power-registration constants. `src/farmbench/engine/power-system.ts#powerExportQuoteCents` is the exported state-meter quote authority.
Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/weather.ts`
Resolved (verified in current source; do not re-report as open):
- F-PE-02 is resolved: get_power_status publishes exportQuote, gridExportShare, settlementDueDay, lastExportDay and enablingTool settle_power_export.
- Double-credit, outage (GRID_DOWN) and lien-release gates are resolved in power-system.ts and diversification.ts.
- Caller-supplied kWh/price is resolved: those args are echoed in ignoredArgs and powerExportQuoteCents reads the state meter.
Remaining caveat: the field-conversion claim is withdrawn - ENERGY_TECHNOLOGIES is only [solar, wind] and no purchasable meter asset exists - but the audit's Medium items remain source-visible: the export receivable is not priced into NAV and there is no settlement prompt or deadline. No runtime probe was performed.
