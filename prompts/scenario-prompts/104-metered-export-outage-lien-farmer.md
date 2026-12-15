# Prompt: The metered-export-outage-lien farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: a farm whose power-export revenue must survive a multi-day grid outage while the export asset is pledged as loan collateral**. No existing scenario combines the outage, the metered export and the lien gate in one season.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md#Final energy settlement guards` — lien gate and metered export.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — pledge and payoff authority.
- `lat.md/enterprise-economics.md#Diversified enterprises` — export metering and fallback.
- `lat.md/events-markets.md#Events` — the multi-day grid-outage event.
- `lat.md/scoring.md` — NAV basis and forced-liquidation haircuts.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow enterprise profitably. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Meter truth** — the export meter accrues only state-derived surplus kWh, with caller price and quantity arguments ignored at `sell_power_export`.
2. **Outage** — the seeded `power_outage` event cuts grid power for its documented multi-day window, pauses export and reports an actionable incident.
3. **Critical load** — generator auto-transfer and fuel burn keep required chores alive on carried outage nights; a notice-only standby switch is a finding.
4. **Lien gate** — with the export asset pledged, `lienSaleGuard` blocks settlement on both the canonical tool and the `settle_power_export` alias, returning the release enabling tool.
5. **Release and basis** — a posted payoff releases the lien, one metered settlement posts cash, and the same asset is valued once in the forced-liquidation basis.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/engine/lender.ts#lienSaleGuard` — that both export tool names share one settlement and one lien gate.
- `src/farmbench/engine/events.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the outage, the standby effects and the NAV bases agree on the same persisted asset.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`.
Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
Resolved since audit: No prior folder/findings existed; cross-lens fixes re-verified as present: one authoritative `lienSaleGuard` on both export tool names, shared `power-system.ts` Night carry, and a one-time metered settlement guard; M104-01/M104-03 resolved (`reportGridOutage` normalizes `cause`; pledge/release notices use `nextCreditSequence`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Low) MEX-01 - `generatorUsable` accepts a generator with no `generator_auto_transfer` asset; MEX-02 - the export meter accrues while the grid is down; MEX-03 - the `power_export` lien branch is unreachable.