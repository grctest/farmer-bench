# Prompt: The market analyst (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `market_analyst` information provider**. This is not the whole marketing system, a grain-marketing persona, a generic price-forecast review, or an information-source audit of every advisor. The question is whether this **one provider** is simulated end to end: the `market_analyst` source with 0.60 accuracy, 0.10 bias, 50,000¢ fee, 1-day lag and 0.25 owner-hours, the fact that it does not sell what it recommends, and the market reports, forecasts, price spikes, supply shocks, basis and HTA/options advice and buyer-reputation guidance it supplies. Everything about the analyst that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a marketing decision directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — advice sources, accuracy/bias, fee, lag, freshness and conflicts.
- `lat.md/events-markets.md`, `lat.md/marketing-channels.md` — price spikes, supply shocks, basis, HTA/options and buyer channels.
- `lat.md/providers.md`, `lat.md/enterprise-economics.md#Options and negotiation` — counterparty kind and the no-conflict posture.
- `lat.md/finance.md`, `lat.md/finance-night.md` — the 50,000¢ fee and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — advice tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — the 1-day lag and what scoring counts.
- `lat.md/invariants.md` — advice-state validity across a tick and the year boundary.

From these documents first, understand how the advice surface, the four-phase/365-day clock, the 1-day lag and the public tool schemas are supposed to work, and what a complete analyst engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and buying market advice: request a report, read the forecast, decide whether to sell spot or use basis/HTA/options, and weigh buyer-reputation guidance. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this provider works. The agent pays 50,000¢, waits the 1-day lag, spends 0.25 owner-hours and applies the 0.60 accuracy / 0.10 bias to the advice, knowing the analyst does not sell what it recommends. It reconciles the fee against cash and NAV and checks that a forecast actually changes a marketing decision rather than only a message.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the market analyst

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these analyst-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the `market_analyst` entry in `PUBLISHED_ADVICE_SOURCES` carries accuracy 0.60, bias 0.10, fee 50,000¢, lag 1 day, 0.25 owner-hours and a no-conflict flag, and that `get_advice` / `infoAdviceToolEntries` plus `exportToolSchemas` expose it exactly once. Check the no-conflict posture is discoverable and that no alias collapses the analyst into the dealer or weather service.

2. **What it actually does versus what it only records.** Determine whether advice changes a real marketing decision or only returns a message. Verify the handler produces a usable forecast with price spikes, supply shocks, basis and HTA/options guidance, that the 0.60/0.10 draw shapes it, and that a low-quality report changes a sell/hold decision rather than only a displayed label.

3. **Best time to engage.** With a 1-day lag and `ADVICE_FRESHNESS_DAYS = 3`, advice is only useful if consumed within three days; best practice is to request it before a planned sale and act while fresh. Check the agent can see the lag, fee and freshness and that a stale report cannot be treated as current.

4. **Worst time to engage and lag consequences.** Requesting advice the day before a price spike, or after a supply shock has already cleared, means the 1-day lag and 50,000¢ fee buy nothing. Check a request cannot be backdated and that acting on a stale or low-accuracy report does not mint a guaranteed profit.

5. **Booking, lead time and capacity.** Verify advice requests are idempotent by day/topic, that the 1-day lag is counted by integer days through `runTick` and that there is no invented analyst capacity. Check duplicate requests cannot double-charge the 50,000¢ fee and that 0.25 owner-hours are actually deducted.

6. **Pricing and reputation.** Verify the 50,000¢ fee is fixed and not caller-adjustable, that accuracy 0.60 / bias 0.10 shape the report, and that the no-conflict flag is honest (the analyst does not sell the commodity it recommends). Check buyer-reputation guidance cannot override a real channel price and that a failed request never mints cash back.

7. **Service quality and gates.** Verify the accuracy/bias draw is applied and that a poor roll degrades forecast quality rather than always returning a perfect forecast. Check that price-spike and supply-shock advice feeds a real marketing decision and that basis/HTA/options guidance changes a sale path where documented.

8. **Cancellation, penalties and failure modes.** Verify cancelling or failing a request has a defined non-destructive outcome and that rejection codes (insufficient cash, wrong phase, stale topic, duplicate request) are specific and recoverable. Check no path charges the fee while dropping the report, and that guards leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** Advice touches marketing state, cash and the agent's decision, not field, herd or machine state. Verify no hidden dependency on labour or machine capacity, that reading advice does not silently mutate inventory, and that buyer-reputation guidance is grounded in persisted standing.

10. **Settlement, ledger and NAV.** Verify the 50,000¢ fee posts once through `postLedgerEntry`, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it. Check persistence across `runTick` and the year boundary and that no second path recharges the same report.

11. **Standing and reputation.** Verify whether buying advice moves buyer or counterparty standing through `COUNTERPARTY`/`counterpartyKind`; if the relationship is standing-neutral, flag it explicitly. Check that buyer-reputation guidance is read from real standing bands and that any claimed effect has a live caller.

12. **Profit and repeatability.** Reconcile the 50,000¢ cost against the value of a correctly timed sale in a fixed-seed season, including a low-accuracy report; a second request must work with fresh advice and a new 1-day lag. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after advice, fee and sale, after `runTick` and across the year boundary; that insufficient-cash, stale, wrong-phase and duplicate paths fail safely; and that a fixed-seed 365-day run using the analyst reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — that the analyst source has the stated accuracy, bias, fee, lag, owner-hours and no-conflict flag and is reachable exactly once.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind` — that buyer-reputation guidance reads real standing and the no-conflict posture is represented.
- `src/farmbench/tools/registry.ts#exportToolSchemas` — that the advice schema admits the required topics and actions with no shadow registration.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry` — that advice, the 1-day lag and the fee are observable and settle once.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the fee and any decision survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the market analyst and the advice systems that make it work. Do not audit every marketing channel, the full information-network source list, other specialists or farm operations except where advice directly depends on them (a price, a standing band, a fee). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as an HTA/options recommendation or the freshness window is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/market-analyst/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/market-system.ts#depositFuturesMargin` and `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL` are exported futures-margin authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/market-system.ts`
Resolved (verified in current source; do not re-report as open):
- Missing sourceId alias, absent rejection codes and the zero-cost cash gate are resolved in info-advice.ts and tool-codes.ts.
- Idempotency, Night delivery and the persisted delivered signal are resolved.
Remaining caveat: MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change any settlement) remains High; no runtime probe was performed.
