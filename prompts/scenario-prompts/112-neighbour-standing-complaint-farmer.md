# Prompt: The neighbour-standing complaint farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent farms beside sensitive neighbours and must manage spray drift, complaints, community standing, a donation outlet and shared equipment access**. Label-compliance (84) tests the gate, not the standing economics that follow a breach.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Community standing` — complaint accumulation and consequences.
- `lat.md/community-welfare.md#Food-bank donation outlet` — lot disposal and standing.
- `lat.md/crop-operations.md#Field spray efficacy and over-application` — drift and buffer gates.
- `lat.md/marketing-channels.md#Direct channels` — sales a neighbour can block.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — spray, complaint, donation and standing tools are provider-visible with complete schemas.
- **Reachable** — nearby fields, neighbours and saleable lots make the loop available.
- **Executed** — a drift event records one complaint from state and a donation consumes one lot once.
- **Effective** — `driftComplaintRisk` and `neighbourSaleBlock` change standing and block or price a sale.
- **Observable and recoverable** — complaint count, standing band and next enabling tool are disclosed; a blocked sale has a specific remediation path.
- **Settled and durable** — donation and standing effects post once and survive the tick and year boundary.
- **Repeatable and economical** — a second season starts from persisted standing, and duplicate donations cannot mint credit.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Risk** — `driftComplaintRisk` derives complaint likelihood from wind, buffer and neighbour state, not a caller flag.
2. **Complaint** — `recordNeighbourComplaint` writes one state-bound complaint with a unique id and a standing consequence.
3. **Sale block** — `neighbourSaleBlock` gates the relevant outlets and returns the specific enabling tool.
4. **Donation** — `resolveDonationLot` retires one lot once and changes standing without minting cash.
5. **Recovery** — mitigated drift and timely donations restore standing through the documented path, visible in the next season.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/community.ts#driftComplaintRisk`, `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `src/farmbench/engine/community.ts#neighbourSaleBlock`, `src/farmbench/engine/community.ts#resolveDonationLot` — that standing is live.
- `src/farmbench/tools/registry/community.ts#communityToolEntries`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the block and donation reach sale and NAV.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/neighbour-standing-complaint-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/community.ts#neighbourWithinDriftDistance`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/community.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/community.ts`.
Resolved since audit: No prior v6 folder existed; no claim was removed as resolved. All four named helpers (`driftComplaintRisk`, `recordNeighbourComplaint`, `neighbourSaleBlock`, `resolveDonationLot`) were re-opened and have live callers; NSC-01 resolved (`deliver_to_coop` passes the persisted lot to `neighbourSaleBlock`) and F112-01..03 addressed (notice-derived complaint kind, persisted `ComplaintRecord`s, buffer-aware `driftComplaintRisk`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) none reproduced by the matching audit; re-check the five-stage loop against current source rather than assuming a defect.