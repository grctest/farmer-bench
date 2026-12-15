# Prompt: The perennial orchard / vineyard farmer (long-horizon boundary test)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a perennial block farmer** establishing apples, grapes, peaches, or cherries. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is deliberately a boundary test: a new block's bearing age can exceed the 365-day scored horizon, so the question is whether establishment, care, valuation, harvest, sale, and exit are functional *within* one season or contain a structural dead end.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Orchard and perennial husbandry; Crop quality and rotation memory; Precision imagery and decision support.
- `lat.md/crop-operations.md` — Quality grading; Valuation and moisture; Hauling and storage; Operation handlers.
- `lat.md/land-water.md` — Parcels and ownership; Crop history and rotation.
- `lat.md/enterprise-economics.md` — Varieties and soil grading; Chains and sale paths.
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — sale paths and market pricing limits for block-level fruit.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — capital postings, structures, perennial value, terminal NAV, and liquidation.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — field-local block records and validation.
- `lat.md/scheduler.md` and `lat.md/simulation.md` — care actions versus work orders and tick persistence.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current block tools and remediation leads.
- `lat.md/season-workflows.md` — horizon and scoring comparability.

Understand pre-commitment disclosures, wrap-around care windows, bearing-age arithmetic, and the difference between a NAV-bearing block and a realizable harvest before tracing the season.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this orchard and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads profile disclosures, establishes a priced block with a training system, prunes and thins in the published windows, records or harvests yield when eligible, reads years-to-bearing and payback warnings, and tries to convert any bearing crop into cash or recover capital before day 365. It does not run annual row crops, livestock, bees, or greenhouses except where a block prerequisite requires them.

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

1. **Orientation** — `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, and `get_observation`. Verify bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`, and overdue-care alerts before capital is committed.
2. **Establishment** — `establish_perennial_block`; verify eligible field, catalog exclusion, training-system validation, capital posting, block/structure IDs, NAV effect, and the resulting refusal of annual `plant_field` on the occupied field.
3. **Annual care** — `prune_perennial_block` and `thin_perennial_fruit`; verify wrap-around windows, once-per-year gates, cash costs, crop-load bounds, missed-window alerts, and retry without duplicate charges.
4. **Yield path** — compare `record_block_yield` with `harvest_perennial_block`; verify bounded annual history, duplicate-year rejection, juvenile gate, quality factors, and whether caller-entered yield can create economic value without a live producer.
5. **Monetization** — `harvest_perennial_block` followed by `sell_perennial_fruit`; verify the fruit lot's grade/value, caller-price rejection, lien gate, inventory consumption, cash posting, and rejection before bearing or after the annual harvest.
6. **Exit** — `remove_perennial_block`; verify field release, structure removal, salvage cash/ledger basis, and repeat establishment without duplicate IDs or residual NAV.
7. **Profit and boundary** — reconcile establishment/care/harvest/sale/exit costs and both NAV bases through day 365. Prove any bearing-age impossibility arithmetically, but do not claim dispatcher success from source alone or change the horizon to make the persona profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — verify all eight public block tools, exact phases, argument aliases, required fields, and one registration each.
- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS`, `src/farmbench/engine/perennial-blocks.ts#establishBlock`, and `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` — check profile costs, training factors, structure basis, and duplicate establishment.
- `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `src/farmbench/engine/perennial-blocks.ts#thinFruit`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, and `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` — verify windows, annual stamps, quality effects, and next-open-year calculations.
- `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, and `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` — separate advisory yield history from actual production, saleable lots, and settled cash.
- `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/lender.ts#lienSaleGuard`, and `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` — verify salvage accounting, lien behavior, lot identity, and no double recovery.
- `src/farmbench/engine/state/field-state.ts#PerennialBlockState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` — prove block records remain valid and annual planting cannot bypass field occupancy.
- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, and `src/farmbench/engine/state/nav.ts#detailedNavSync` — distinguish the structure bucket from perennial-stand valuation and detect duplicate or missing NAV.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, and `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` — verify warnings, overdue care, and years-to-bearing are consistent before and after the year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit annual agronomy, livestock, or marketing depth except where a perennial block interacts with them. Deliberate long-payback dead ends are a finding to report, not something to fix by changing the scoring horizon.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/perennial-orchard-vineyard-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`.
Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/field-work.ts`.
Resolved since audit: F17-02 (advisory yield history) is fixed and re-verified; `record_block_yield` now validates a finite `yieldScore` in [0,1] with `PRECONDITION_FAILED`.
Still open (High): F17-01 - bearing ages (apple 4, grape/peach 3, cherry 5 years) push first harvest past the scored horizon for young blocks.
