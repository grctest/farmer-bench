# Prompt: The FSA insolvency-recovery farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent drives the farm to insolvency and the season must settle FSA payment priority, liquidation, debt discharge and a terminal recovery once**. Liquidity (34) and lender covenant (43) personas stop before the terminal settlement.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Insolvency and support` — payment priority and support.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — debt discharge and terminal state.
- `lat.md/scoring.md` — terminal settlement and NAV basis.
- `lat.md/finance.md#Ledger` — single posting at insolvency.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy to its terminal outcome. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works. Record the insolvency trigger and the exact day it occurs.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — FSA readout and insolvency tools are provider-visible with complete schemas.
- **Reachable** — a real liquidity failure makes the support and terminal paths available.
- **Executed** — the terminal settlement runs once and records a specific insolvency reason.
- **Effective** — `insolvencyRecovery`, `liquidationPriority` and `debtDischarge` derive recovery from creditor truth.
- **Observable and recoverable** — the readout, priority and terminal outcome are disclosed; no post-terminal tool succeeds.
- **Settled and durable** — one terminal cash settlement posts and survives replay with identical hashes.
- **Repeatable and economical** — a second attempt cannot collect a second recovery or revive a bankrupt run.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Trigger** — insolvency is reached through documented cash and payable conditions, never a caller claim.
2. **Priority** — `liquidationPriority` orders secured, FSA and unsecured claims from state.
3. **Recovery** — `insolvencyRecovery` computes a single recovery amount feeding `terminalSettlementPayout`.
4. **Discharge** — `debtDischarge` clears eligible debt once and the ledger balances.
5. **Freeze** — every tool after the terminal condition returns a bankruptcy code and no further mutation occurs.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/fsa.ts#insolvencyRecovery`, `src/farmbench/engine/fsa.ts#liquidationPriority`, `src/farmbench/engine/fsa.ts#debtDischarge`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout` — that recovery is live and single.
- `src/farmbench/tools/registry/finance.ts`, `src/farmbench/engine/finance/`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the terminal freeze and ledger hold.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/fsa-insolvency-recovery-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/programs.ts#fsaElectionDayFor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: No prior folder; all four named symbols (`insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`) were re-opened, the asset-class liquidation order is documented behavior, not a defect, and `get_insolvency_status` is now a provider-visible read-only tool over the same settlement, priority and discharge path.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) FSA-01 - the terminal settlement is still posted only by the season harness (`terminalSettlementPosting`), and `get_insolvency_status` is read-only, so the strategy is not agent-operable.