# Prompt: The apiary-to-orchard pollination-grade farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: rented colonies are the critical input to a perennial fruit block, and bloom overlap or a bloom-spray breach changes the fruit grade and the apiary fee**. Scenarios 17, 100 and 95 cover the orchard, the apiary and a mixed crop, but not the seam between them.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md#Orchard and perennial husbandry` — perennial blocks and years-to-bearing.
- `lat.md/enterprise-economics.md#Apiary quality` — contracts, standing and honey grade.
- `lat.md/weather.md#Daily weather` — bloom weather and spray windows.
- `lat.md/remediation-state.md#Agent-readiness v4 wave 1` (absent from this checkout) — apiary and contract fixes to re-verify.
- `lat.md/scoring.md` — graded lots and NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow enterprise profitably. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works. Record the bearing status of the orchard block so a years-to-bearing impossibility is reported rather than ignored.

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

1. **Contract** — the pollination contract exposes its bloom window and required hive count, reserves colonies once, and charges the documented booking fee.
2. **Placement** — `rentedHivesForField` and placement factor attribute real colonies to the orchard block, with a caller hive count unable to inflate the effect.
3. **Bloom overlap** — `pollinationSensitivity` and `pollinationFactor` change fruit set or grade only when hives are present during the actual bloom window.
4. **Spray breach** — `contractBloomSpray` prices a bloom spray beside rented hives through standing, fee docket and colony health, not just a notice.
5. **Settlement** — the fruit lot grades and settles once at the state-derived value, the apiary fee pays once, and NAV holds both enterprises without a double credit.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/bees.ts#rentedHivesForField`, `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/bees.ts#pollinationSensitivity`, `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` — that the contract effect reaches the orchard.
- `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the pollination input is consumed by harvest settlement and both enterprise values are counted once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`.
Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`.
Resolved since audit: Apiary booking-fee and contract seams resolved (`bees.ts#rentedHivesForField` and `apiary-gates.ts#contractBloomSpray` live); graded-lot NAV has a single authority at `computeNav`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) F106-01 - standard apple/grape/peach/cherry blocks cannot bear inside 365 days (3-5 yr bearing age; strawberry provisional); F106-02 bloom-spray breach never docks fruit grade.