# Prompt: The welfare-premium farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a welfare-certified seller** whose edge is the premium — meeting welfare standards, keeping stocking humane, transporting gently, and documenting husbandry so every sale earns the top band. The purpose is to find out whether this narrower welfare tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Welfare and husbandry; Housing and grazing; Movement, processing, and reportables; Routine procedures.
- `lat.md/community-welfare.md` — Animal care; Housing and pasture.
- `lat.md/livestock.md` — Herds; Detail levels; Dairy and processing.
- `lat.md/enterprise-economics.md` — Chains and sale paths.
- `lat.md/compliance-trade.md` — Food safety; Chain audit and verification.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a welfare-certified herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this premium-earning herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent keeps care ledgers current, holds stocking inside humane bands, manages calving risk and routine procedures gently, and sells only when the welfare gate pays. It does not formulate rations, breed for index, or trade — welfare bands are the whole edge, and unlike production livestock farmers it tests the premium gate rather than the growth curve.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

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

1. **Orientation** — use `get_welfare_report` (`*`), `get_herd_status` (`*`), and `manage_livestock action=inspect` (`M/A/E`) to read herd/farm scores, bands, premium multipliers, care ages, neglect, housing, and transport readiness. Verify that the buyer-standard flag and premium are derived from the same persisted signals.
2. **Care ledgers** — use `husbandry_task` (`M/A/E`) for recorded feed, water, bedding, cleaning, vaccination, deworming, foot trim, shearing, inspection, vet, and disposal duties; use `manage_workforce` (`M/A/E`) with `roster`, `run_round`, and `gaps` for standing care. Trace intervals, duty coverage, neglect, recovery, and vaccine cold-chain efficacy rather than treating a completed task label as proof of welfare.
3. **Housing and stocking** — read `get_herd_guide` (`*`), then use `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, or `graze_paddock` (`M/A/E`) as applicable. Verify capacity, failed-barn headroom, fence/water gates, the 21-day paddock rest, residual limits, stocking-density pressure, and the housing inputs to `herdWelfare`.
4. **Husbandry** — trace `manage_livestock` actions `breed`, `assist_birth`, `parturition`/`calving`, and routine procedures plus `husbandry_task task=shear`. Verify `dystociaAtCalving` at Night, `dystociaRisk` in immediate assistance, state-derived operator skill, paid complications, shearing relief, and the annual wool-clip guard.
5. **Transport** — compare `manage_livestock action=sell` with `transport`/`transportCondition` and `transportHours`/`hours`, `manage_livestock action=auction`, `manage_livestock action=processor_delivery`, `cull_livestock`, and `send_to_processing`. Some outlets deliberately ignore caller transport values; verify the actual condition/hours used, mortality/shrink, welfare violation, and price effect on each path.
6. **Premium settlement** — trace `sell_product` through `sellLivestockProduct`, `process_livestock` lot creation, `cull_livestock`, `manage_livestock sell`, auction, `send_to_processing`, and processor delivery. Distinguish the welfare price multiplier from the processor welfare floor; do not assume `farmMeetsWelfareStandard` gates every outlet. Verify cash versus receivable timing, inventory/head removal, and `livestockSaleGate` parity.
7. **Profit** — reconcile care, housing, training, transport, disposal, and treatment costs against premium cash, blocked sales, mortality, and terminal NAV. Repeat a care-and-sale cycle and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/livestock-welfare.ts#welfareBand`, `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `src/farmbench/engine/livestock-welfare.ts#farmWelfare`, `src/farmbench/engine/livestock-welfare.ts#farmMeetsWelfareStandard`, and `src/farmbench/engine/livestock-welfare.ts#transportWelfare`; identify exactly which live callers gate versus merely report.
- `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `src/farmbench/engine/care.ts#daysSinceFed`, `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/care.ts#careDutyCoverage`, and `src/farmbench/engine/care.ts#herdIsNeglected` through `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` and `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`.
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`, `src/farmbench/engine/livestock-ration.ts#dystociaRisk`, `src/farmbench/engine/livestock-husbandry.ts#shearingYield`, `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`, and `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`; verify the immediate and Night paths do not double-credit or double-charge.
- `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`, `src/farmbench/engine/housing.ts#HOUSING_KINDS`, `src/farmbench/engine/housing.ts#HOUSING_FULL`, `src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift`, and `src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable` through `src/farmbench/tools/registry/housing.ts#housingToolEntries` and the livestock tick.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement`, `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`, and `src/farmbench/engine/livestock-processing.ts#auctionSale`; compare every outlet in `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, and `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; reconcile `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted welfare/transport/price labels, duplicate herd/lot/certificate/notice IDs, integer head and inventory quantities, partial-sale rollback, receivable settlement, repeated shearing or care credit, all-outlet sale-gate parity, and recovery after a welfare rejection.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, disease treatment, or price timing except where a welfare decision directly changes them. The lens is whether welfare premiums are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/welfare-premium-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/animal-care.ts`.
Resolved since audit: WP-01 (Critical) - care feed is inventory-backed and posts a balanced ledger entry via `creditCareReserves`; repeated `husbandry_task task=feed` without a real lot is rejected; all-outlet `livestockSaleGate` and state-derived `settledLotPriceCents` are live; WP-03 - `DELIVERY_WELFARE_FLOOR` now *is* `WELFARE_MINIMUM_STANDARD`, with no local duplicate.
Still open (Low): WP-08 - bedding staleness is scored only for poultry litter; every mammal keeps the full bedding score however stale the care ledger is.
Matching audit re-read: `prompt_results/agent-readiness-v6/welfare-premium-farmer/findings-and-fixes.md`.
