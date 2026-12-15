# Prompt: The pollination-service apiary (colonies rented out, no honey)

You are auditing FarmBench for agentic readiness under **one narrow production strategy: an apiary whose revenue is rented pollination rather than honey**. This is distinct from the honey farmer scenario because offers, colony placement, fee authority and the loss of on-farm pollination contribution carry the season.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/agent-readiness.md#V4 scenario sweep (current implemented state)` (absent from this checkout) — the pollination-service lens in the sweep.
- `lat.md/remediation-state.md#Agent-readiness v4 wave 1` (absent from this checkout) — apiary contract fixes to re-verify.
- `lat.md/livestock.md#Apiary` — colony identity and apiary state.
- `lat.md/livestock.md#Shared apiary gates` — split and contract gates.
- `lat.md/livestock.md#Pollination booking-fee fallback` — the no-delivery fee rule.
- `lat.md/plan-prompts.md#Animal entities` (absent from this checkout) — animal entity audit contract.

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

1. **Contract exposure** — `manageApiaryContracts` exposes `offers`, `accept_contract`, and `inspect_contracts` with a schema admitting offer ids, field ids and positive-integer hives; no provider alias is missing.
2. **Colony reservation** — `activePollinationContractColonyIds` reserves living colonies onto the field and frees them on cancellation; a record without a colony move is a finding.
3. **Fee authority** — `calibratedPollinationFeeCentsPerHive` is the live price, immune to caller and channel-gate override.
4. **Yield contribution** — `pollinationFactor` and `pollinationSensitivity` read rented colonies at bloom; the no-delivery booking-fee share settles only as a booking fee.
5. **Recurrence and invariants** — `assertApiaryContracts` and fresh offers hold through the tick and year boundary with one contract per year and no double credit.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` — that offers and colony reservation are live.
- `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/bees.ts#pollinationSensitivity`, `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` — that yield and fee derive from state.
- `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` — that contract state stays valid across ticks.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/pollination-service-apiary-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`.
Resolved since audit: F100-01 (prior High revenue direction) is resolved - `bees.ts` branches on `direction === 'rent-out'` and posts `debit cash / credit custom_work` with cash synced; also booking-fee settlement, `settlementDueDay` deadline readout and `fieldId` stamped on `apiarySeams`. F100-02 is also resolved - `cancel_contract` is in the `invokeApiaryTool` routing set (`src/farmbench/tools/livestock/apiary.ts`) and `manageApiaryContracts` implements cancellation with a once-keyed deposit refund and seam release.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Low) PS-01 - a calendar-fallback contract (no field stand bloom window) reserves colonies but carries no `fieldId`, so delivery cannot be recorded.