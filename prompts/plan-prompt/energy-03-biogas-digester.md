# Prompt: biogas digester (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `digester` (biogas) facility (2,000,000¢ capital, 1,000,000¢/yr flat revenue, 100-head minimum, `digestate` byproduct)**. The question is whether **one digester** is simulated end to end: `buildDigester` with its head-count gate, the flat `settleBiogasRevenue` payment and its once-per-year guard, `digesterNavDeltaCents`, the `digestate` byproduct (10 kg/head/season at 2¢/kg) through `applyDigestate`, observation and durability.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md` — Diversified enterprises; Options and negotiation.
- `lat.md/weather.md` climate regimes — Solar radiation and regime multipliers.
- `lat.md/land-water.md` farm utilities — Grid export and power meter.
- `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md` — NAV, settlement and storm integration.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Diversification tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for biogas digester is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with a 100+ head herd that builds a digester. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks the head gate, pays capital, settles flat biogas revenue once a year, applies digestate to land and tracks NAV. The digester is capital and byproduct state, not a waste strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for biogas digester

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

1. **Identity and profile.** The digester is a manure-to-energy facility (`DIGESTER_MIN_HEAD = 100`, `DIGESTER_CAPITAL_CENTS = 2,000,000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000`, `BIOGAS_REVENUE_IS_FLAT = true`). Verify `buildDigester` publishes these constants, that `get_enterprise_status` exposes condition, head gate and settlement due date, and that every number is state-derived.

2. **Build and head-count gate.** Verify `buildDigester` refuses below 100 head, charges 2,000,000¢ once, creates a NAV-bearing structure and posts nothing on failure; verify a second build is rejected with a specific code.

3. **Flat revenue and settlement.** Verify `settleBiogasRevenue` pays the flat 1,000,000¢ once per year (or the published cadence), rejects a duplicate claim with a specific code, and that a caller cannot supply the payment amount.

4. **Digestate byproduct.** Verify `DIGESTATE_PRODUCT_ID = 'digestate'`, `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10` and `DIGESTATE_VALUE_CENTS_PER_KG = 2` produce a real inventory lot and that `applyDigestate` moves it into soil state once.

5. **NAV and decommission.** Verify `digesterNavDeltaCents` reaches `computeNav`/`computeDetailedNav` once and that the digester is not double-counted with the power or environmental-quality NAV buckets.

6. **Observation and alerts.** Verify the digester status tool and `buildObservation` disclose the head gate, condition, settlement due day, digestate lot and the next enabling tool (`settle_biogas_revenue`, `apply_digestate`).

7. **Failure modes and recovery.** Enumerate an insufficient herd, insufficient cash, a duplicate build or settlement, a caller-forged payment and a blocked digestate application. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year through 2,000,000¢ capital, 1,000,000¢ flat revenue and digestate value, repeat a second year to prove state and settlement history persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `#DIGESTER_MIN_HEAD`, `#DIGESTER_CAPITAL_CENTS`, `#DIGESTER_ANNUAL_REVENUE_CENTS`, `#BIOGAS_REVENUE_IS_FLAT`, `#settleBiogasRevenue`, `#digesterNavDeltaCents` — that the digester is a gated, once-per-year capital asset with real cash and NAV effects.
- `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`, `#DIGESTATE_PRODUCT_ID`, `#DIGESTATE_KG_PER_HEAD_PER_SEASON`, `#DIGESTATE_VALUE_CENTS_PER_KG` — that the byproduct lot is real, integer and caller-proof.
- `src/farmbench/engine/weather.ts#DailyWeather`, `src/farmbench/engine/weather.ts` clear-sky curve and `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`, `src/farmbench/engine/observe-views.ts#solarMjToday` — that the weather signal reaches generation and observation.
- `src/farmbench/engine/power-system.ts#creditPowerExportMeter`, `#powerExportQuoteCents`, `#settlePowerExport`, `src/farmbench/tools/registry/diversification.ts` — that export and settlement tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that NAV, liability and cash survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `digester` site and its power/energy state. Audit fields, storms, lenders and the power grid only where an energy action directly depends on them. The optional power-continuity NAV bucket now has a live opt-in producer (`applyPowerAvailabilityBucket` derives `availabilityFactor` from power state); confirm it is priced only in that bucket and not double-credited. A standing energy claim that never settles is the finding this prompt exists to surface.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/energy/biogas-digester/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` and `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` are newly exported power-registration constants. `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG` is exported for digestate handling.
Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/weather.ts`
Resolved (verified in current source; do not re-report as open):
- The decommission-discharge seam (SO-01/WI-01) is resolved: retire_enterprise target:energy releases the payable once and clears energyUse.
- The observation mislabel (F-BG-01/F-PE-01) is resolved: observe-views.ts publishes digesterAnnualRevenueCents from the installed record, not digesterNavDeltaCents.
- Caller-supplied kWh/price is resolved: those args are echoed in ignoredArgs and powerExportQuoteCents reads the state meter.
- Unregistered result codes, missing digesterStatus fields and the missing single-sale-gate/once-per-year guard are resolved in diversification.ts and diversified-enterprises.ts.
Remaining caveat: no High or Critical finding is open, but the audit's Medium items remain source-visible - the flat biogas payment survives feedstock loss (`settleBiogasRevenue` never re-checks the head gate), the advertised `digesterNavDeltaCents` disagrees with `computeNav`, and digestate application bypasses manure setback/winter gates - plus Low settlement-deadline and status items. No runtime probe was performed.
