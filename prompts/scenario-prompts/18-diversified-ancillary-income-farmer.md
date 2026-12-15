# Prompt: The diversified / ancillary-income farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a diversified-income farmer** whose revenue comes from non-traditional enterprises — agritourism, field-to-energy (solar/wind), biogas/digester and digestate, off-farm work, and custom work — rather than from maximizing crop or livestock output. The purpose is to find out whether this narrower diversification tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/enterprise-economics.md` — Ancillary income; Diversified enterprises; Chains and sale paths.
- `lat.md/land-water.md` — Reconsidered land enterprises; Farm utilities and power; Farm security.
- `lat.md/environmental-systems.md` — Manure management; Manure application; Manure storage and valorization; Worker safety.
- `lat.md/compliance-trade.md` — Compliance filings; Documents and label constraints; Employment compliance and PPE.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — capital, obligations, transfers, structures, liabilities, and terminal NAV.
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — contract pricing, direct/specialty channels, power-export context, and market timing.
- `lat.md/crops.md` and `lat.md/livestock-systems.md` — field exclusion and herd-size prerequisites only.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — diversified, power, and ancillary state.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current diversification tools and remediation leads.

Understand which income is capped, which assets carry liabilities, and which energy or biogas settlements are manual tools versus live Night callers before tracing revenue.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this diversified farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hosts seasonal agritourism offerings with required coverage, converts a field to solar/wind and settles its annual contract, builds a digester if herd size allows and applies digestate, records ancillary/custom work within caps, and checks NAV and liabilities. It does not optimize crop yields or animal production except as inputs to these enterprises.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, and `get_profit_levers`. Verify published offerings, current sites/digesters, policy prerequisites, capital needs, and decommissioning liabilities before investing.
2. **Agritourism** — `offer_agritourism`; verify seasonal offering IDs, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events, and rejection recovery.
3. **Field-to-energy** — `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` or `settle_power_export`; verify field eligibility, capital/structure/NAV entries, crop-development exclusion, weather-derived revenue, once-per-year settlement, and decommissioning liability. Determine which power-export tool is canonical and whether the other is an alias or duplicate settlement risk.
4. **Biogas** — `build_digester`, `settle_biogas_revenue`, and `apply_digestate`; verify herd-size gate, structure/NAV, annual revenue idempotency, nutrient return, and any live Night caller.
5. **Ancillary/custom work** — `post_custom_offer` and `record_ancillary_income`; verify published rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability, and whether capped jobs post real cash without duplicate income.
6. **Monetization, exit, and NAV** — reconcile every revenue path, `retire_enterprise`, structures, decommissioning/disposal proceeds, obligations, and both NAV bases. Check land-enterprise payments are not double-counted as cash plus receivables.
7. **Profit and repeatability** — run two offering/settlement cycles or an equivalent second season path through day 365; test denied coverage, exhausted caps, duplicate annual settlement, retirement, and invariant durability. Separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, and `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` — verify exact names, phases, required arguments, and one registration per diversification/power-export action.
- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`, `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`, and `src/farmbench/engine/non-crop-insurance.ts#policyActive` — trace season/headcount/policy gates and balanced revenue/labour postings.
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`, `src/farmbench/engine/power-system.ts#settlePowerExport`, and `src/farmbench/engine/power-system.ts#powerExportQuoteCents` — verify caller-independent energy economics, meter truth, annual idempotency, and duplicate tool behavior.
- `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`, and `src/farmbench/engine/soil.ts#applyNutrients` — trace herd prerequisites, revenue, nutrient mutation, and live callers.
- `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents`, `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`, `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`, `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`, `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents`, and `src/farmbench/tools/registry/finance.ts#financeToolEntries` — verify posted-offer matching, caps, owner conflicts, caller-rate rejection, and late costs.
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents`, and `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` — check `retire_enterprise` asset removal, payable/cash settlement, record validity, and repeat retirement.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, and `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket` — prove energy fields stop crop development and assets/liabilities enter NAV once.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — identify actual Night callers, observation coverage, safe-integer/duplicate-ID guards, rollback, and persistence across ticks.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the depth of crop/animal production except where an enterprise gates on it (herd size for a digester, fields for energy). Ancillary income is in scope as a priced farm operation, not as a life story.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`.
Changed files: `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/diversification.ts`.
Resolved since audit: F18-01 is resolved because `retireDiversifiedEnterprise` now discharges each asset's decommission liability against accounts payable (with proceeds and a cash gate) before clearing `energySites`; the power-export canonical/alias pair is re-verified (caller price/quantity ignored via `ignoredArgs`) as a non-finding.
Still open: none reproduced in current source; re-check the seven-stage loop rather than assuming a defect.
