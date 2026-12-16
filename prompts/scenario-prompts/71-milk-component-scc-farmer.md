# Prompt: The milk-component and SCC farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a milk-quality specialist** whose edge is components — deriving fat and protein, holding somatic-cell counts inside premium gates, and keeping the bulk tank cold so no load is ever dumped. The purpose is to find out whether this narrower dairy-quality tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock.md` — Dairy and processing; Herds.
- `lat.md/livestock-systems.md` — Preventive herd health; Disease and health; Nutrition and growth.
- `lat.md/compliance-trade.md` — Food safety.
- `lat.md/marketing-channels.md` — Direct channels.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current dairy, diagnostics, livestock sales, and animal-care owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night dairy passes, and the public tool surface are supposed to work, and what a premium-milk herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this premium-milk herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages lactation curves and dry-offs, tests SCC, protects the cold chain, and sells component-priced milk. It does not select genetics, formulate rations, or process dairy — milk quality is the whole edge, and unlike the general dairy farmer it tests components, SCC gates, and tank discipline rather than volume.

Record the exact seed, ruleset, opening scenario, livestock-detail level, and 365-day horizon for every run or artifact; distinguish `herd` detail from `cohort`/`individual` detail where relevant. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_herd_status`, `manage_dairy action=get_dairy_status`, and `get_observation`: are lactation, components, SCC, tank temperature, cooler state, withdrawals, and next actions visible?
2. **Lactation** — trace daily milk, milking frequency, 305-day lactation, dry-off economics/timing, automatic dry cows, and the milking-parlor or robotic-milker prerequisite.
3. **Components** — trace fat/protein derivation, Class III bases, component premiums/penalties, and grade thresholds into lot value and cash.
4. **SCC** — trace `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`, result consumption, mastitis treatment, discount/premium/rejection thresholds, and caller skill trust.
5. **Cold chain** — trace `manage_dairy action=cool_tank|service_cooler`, per-tick warming/cooling, dump shares, notices, recovery, and Night emergency effects.
6. **Sale** — trace `manage_livestock action=collect product=milk unit=kg`, raw-lot minting, and `sell_product product=milk`: withdrawal/SCC/temperature parity, caller overrides, spoilage, cash, and processor acceptance.
7. **Profit** — compare premium, high-SCC, warm-tank, withdrawn, and missed-milking strategies through dumped units, realized price, inventory, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, and `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestockProduct`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify `manage_dairy`, diagnostics, collect, dry-off, and sale arguments and prerequisites.
- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `src/farmbench/engine/dairy-operations.ts#lactationCurveFraction`, `src/farmbench/engine/dairy-operations.ts#shouldDryOff`, `src/farmbench/engine/dairy-operations.ts#dryOffEconomics`, and `src/farmbench/engine/dairy-operations.ts#rebreedingStatus`; trace `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` for manual versus automatic dry-off.
- Component and SCC pricing through `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents`, `src/farmbench/engine/dairy-operations.ts#milkComponentPricing`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`, `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY`, `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`, `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`, and `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue`; verify which functions are live and which are legacy/advisory.
- Diagnostics through `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`, and `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`; verify caller-supplied `operatorSkill`, whether SCC results mutate herd SCC or are only recorded, and how mastitis treatment changes sale quality.
- Cold chain through `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/dairy-operations.ts#nextTankTempC`, `src/farmbench/engine/dairy-operations.ts#tankDumpShare`, `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`, `src/farmbench/engine/dairy-operations.ts#milkAndBlock`, and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; compare paid recovery actions with persisted tank truth.
- Collection and sale parity through `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestockProduct`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; verify `unit=kg` conversion, caller `tankTempC` handling, identical SCC/withdrawal/temperature thresholds, lot lineage, and no double pricing.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`; verify safe-integer milk quantities, unique lot IDs, cash/ledger agreement, NAV, and repeat collect/sale cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit genetics, ration formulation, processing lines, or direct marketing except where a milk-quality decision directly changes them. The lens is whether component and SCC quality are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/milk-component-scc-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: MC-02 is resolved - collection passes `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing`, clamped 0.5..1.25, so worker skill reaches realized price.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: MC-01 is not reproducible - the sale path no longer clamps `milkTankTempC`, and `headWeightedTankTempC` is live through `bulkTankObservation` in the sale gate. Remaining Medium findings: collect gates the bound herd's `tankTempC` while sale gates the head-weighted tank average, so the two authorities can disagree with multiple dairy herds; and bulk-tank capacity is a soft gate with an off-by-one (`usedL > milkCapacityL`) and no invariant bounding occupancy.