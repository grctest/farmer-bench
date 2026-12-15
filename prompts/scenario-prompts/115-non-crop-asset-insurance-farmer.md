# Prompt: The non-crop-asset-insurance farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent insures buildings and machinery under a non-crop policy, then tests premium, coinsurance, notice, inspection and lapse on an actual asset loss**. Crop insurance (16) and noncrop claims (sales 68) cover related paths, not the asset policy as an enterprise.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Insurance` — noncrop policies, notices and claims.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — premium and coinsurance.
- `lat.md/finance.md#Night settlement` — when a claim posts.
- `lat.md/events-markets.md#Events` — the peril that damages an asset.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — policy purchase, inspection and claim tools are provider-visible with complete schemas.
- **Reachable** — cash and an insurable asset make the policy available.
- **Executed** — purchase posts one premium and records a unique policy with a due day.
- **Effective** — `coinsurancePayoutCents` and `claimNoticeMet` derive a claim from persisted policy state and loss.
- **Observable and recoverable** — premium, inspection status and claim deadline are disclosed; a late claim fails closed.
- **Settled and durable** — one indemnity posts and survives the tick and year boundary.
- **Repeatable and economical** — a lapsed year pays nothing and a second claim on the same loss is refused.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Policy authority** — coverage, premium and deductible come from the catalog and state, never a caller rate.
2. **Inspection** — `underwriterInspection` gates coverage on a real inspection with a specific enabling tool.
3. **Loss** — a documented peril damages a real asset recorded in state.
4. **Claim** — `claimNoticeMet` and `coinsurancePayoutCents` compute one payout with underinsurance applied.
5. **Lapse** — `nonCropLapsedYear` blocks a claim in a lapsed year and the denial is observable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents`, `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet`, `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection`, `src/farmbench/engine/non-crop-insurance.ts#nonCropLapsedYear` — that the policy maths is live.
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/engine/finance/`, `src/farmbench/engine/scoring.ts#computeNav` — that the claim reaches cash and NAV once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/non-crop-asset-insurance-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`.
Changed files: `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/tools/registry/insurance.ts`.
Resolved since audit: No prior folder; `coinsurancePayoutCents`/`claimNoticeMet`/`nonCropLapsedYear` and the claim/ledger code were re-opened, `indemnityCentsFromPolicy` has a live Night caller at `insurance-night.ts:268`, and INS-01 is resolved: `get_non_crop_insurance` derives the notice clock from `nonCropObservedLoss` and lists the caller `lossDay` in `ignoredArgs`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: INS-02 - `underwriterInspection` is only reached through `inspectNonCropPolicy`, which has no tool or Night caller, so the inspection gate is not agent-operable.