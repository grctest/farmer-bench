# Prompt: The equipment dealer (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `equipment_dealer` advice-and-sales counterparty**. This is not the whole machinery model, an equipment-procurement persona, a generic dealer-relationship review, or an information-source audit of every advisor. The question is whether this **one provider** is simulated end to end: the `equipment_dealer` information source with 0.65 accuracy, 0.20 bias, 0¢ fee, 0-day lag and 0.25 owner-hours, the declared conflict that it sells what it recommends, new-machine lead times of 7/14/21/28/35/42 days by tier, immediate used machines at condition 58 / 2000 hours, repair quotes, auction and relist fees, factory options and calibration kits, and dealer-financed equipment purchases at the 800 bps prime rate plus a rating spread over a 1,095-day term. Everything about the dealer that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a dealer interaction directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — advice sources, accuracy/bias, freshness, conflicts and owner-hours.
- `lat.md/machinery-labor.md#Machinery wear` — machine tiers, lead times, condition, hours and calibration kits.
- `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/events-markets.md` — auction, relist and repair quotes.
- `lat.md/finance.md`, `lat.md/finance-night.md` — equipment-loan pricing and settlement.
- `lat.md/providers.md`, `lat.md/enterprise-economics.md#Options and negotiation` — counterparty kind and the declared seller conflict.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — advice and quote tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — lead-time queues and what scoring counts.

From these documents first, understand how the advice/quote surface, the four-phase/365-day clock, lead-time queues and the public tool schemas are supposed to work, and what a complete dealer interaction is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and dealing with the equipment dealer: read dealer advice knowing it sells what it recommends, request a repair or purchase quote, choose new versus used machines under the tier lead times, fit factory options and calibration kits, and finance through the dealer-financing equipment loan (800 bps prime plus rating spread, 1,095-day term). Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this counterparty works. The agent applies the 0.65 accuracy / 0.20 bias to the advice, spends 0.25 owner-hours per call, plans around a 7–42 day delivery, and reconciles quote, loan and auction/relist fees against cash and NAV. It does not run a dealership; it buys machinery and advice and checks that both settle.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the equipment dealer

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these dealer-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify the `equipment_dealer` entry in `PUBLISHED_ADVICE_SOURCES` carries accuracy 0.65, bias 0.20, fee 0¢, lag 0 days, 0.25 owner-hours and a seller conflict, and that `get_advice` / `infoAdviceToolEntries` plus `exportToolSchemas` expose it exactly once. Check the conflict is discoverable before the agent acts and that no alias collapses the dealer into the market analyst or weather service.

2. **What it actually does versus what it only records.** Determine whether dealer advice changes a real purchase, quote or repair outcome or only returns a message. Verify the handler produces a usable recommendation and quote that the agent can act on, that a low-accuracy/ high-bias roll degrades the recommendation, and that the seller conflict actually biases toward what it sells rather than being a display-only flag.

3. **Best time to engage.** A 0-day lag and 0¢ fee make advice cheap and fast, but a new machine has a 7–42 day lead time; best practice is to request advice and place an order early enough that delivery lands before the work window. Check the agent can see the tier lead time and that `get_advice` freshness is enforced rather than assumed.

4. **Worst time to engage and lead-time consequences.** Ordering a new tier-6 machine 42 days before it is needed, or late in the season, means it cannot arrive in time; used machines are immediate at condition 58 / 2000 hours. Verify the lead-time queue is real, that an order cannot be backdated to immediate delivery, and that the agent sees the tradeoff before committing.

5. **Booking, lead time and capacity.** Verify new-machine lead times are exactly 7/14/21/28/35/42 days by tier and counted by integer days through `runTick`, while used machines arrive immediately at condition 58 and 2000 hours. Check there is no invented dealer capacity limit, that orders are idempotent and that duplicate requests cannot double-order or double-charge.

6. **Pricing and reputation.** Verify quote amounts come from `equipmentDealerQuote` (the single quote authority in `quote.ts`) and `dealerRepairQuoteCents` and cannot be caller-supplied, that auction and relist fees are charged exactly, and that the dealer-financing equipment loan (800 bps prime plus rating spread, 1,095-day term) is priced correctly. Check the seller conflict does not let the dealer override price and that buyer/counterparty standing cannot mint a discount.

7. **Service quality and gates.** Verify the 0.65/0.20 accuracy/bias draw is actually applied, that factory options and calibration kits change machine state and that a calibration-kit purchase reaches `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` where relevant. Check a poor draw or a missed kit changes a real outcome rather than only a label.

8. **Cancellation, penalties and failure modes.** Verify cancelling an order, a failed quote and a returned machine have defined, non-destructive outcomes, with auction and relist fees applied. Check rejection codes (insufficient cash, wrong phase, duplicate order) are specific and that a failed path cannot mint cash or deliver a machine without payment.

9. **Interaction with fields, herds, machines and staff.** Dealer advice and purchases touch machine inventory, cash and work-order capacity, not field or herd biology. Verify a delivered machine becomes a usable asset bound to work orders, that no hidden labour gate blocks a correct order, and that the conflict-of-interest flag is visible at the point of choice.

10. **Settlement, ledger and NAV.** Verify quotes, purchases, fees and loan disbursements post once through `postLedgerEntry`, that cash and NAV reflect them at the same tick, and that `scoreFarmRun` counts the acquired asset and the loan liability. Check persistence across `runTick` and the year boundary and that no second path recharges the same order.

11. **Standing and reputation.** Verify whether dealer interactions move buyer/counterparty standing through `COUNTERPARTY`/`counterpartyKind`; if the relationship is standing-neutral, flag it explicitly. Check that any claimed effect has a live caller and that a seller conflict does not silently improve standing.

12. **Profit and repeatability.** Reconcile the total cost of a dealer purchase (price, options, kit, loan interest, auction/relist) against the value of the machine in a fixed-seed season; a second cycle must work with a new quote and fresh lead time. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after advice, quote, order, delivery and loan, after `runTick` and across the year boundary; that late-order, insufficient-cash, duplicate-order and wrong-phase paths fail safely; and that a fixed-seed 365-day run using the dealer reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — that the dealer source has the stated accuracy, bias, fee, lag, owner-hours and seller conflict and is reachable exactly once.
- `src/farmbench/engine/quote.ts#equipmentDealerQuote`, `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation`, `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` — that quotes, repair quotes, auction/relist fees and the dealer-financing equipment loan (800 bps prime plus rating spread, 1,095-day term) are computed from state and not caller-supplied. **Do not delete the first citation:** verify `src/farmbench/engine/quote.ts#equipmentDealerQuote` against the current tree rather than trusting this premise. If the module or symbol is absent, record a missing single quote-authority finding alongside the implemented pieces listed beside it. If it is present, verify that it is the caller-proof entry point actually consumed by the advice, machinery, repair and auction tools — an exported but unwired quote authority is still a finding.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `src/farmbench/engine/negotiation.ts#counterpartyKind`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the dealer counterparty and its seller conflict are visible and that the advice/quote schemas admit all required actions.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry` — that lead-time queues and settlement are observable and advance on a tick.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that machine assets and loan liabilities survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the equipment dealer and the advice, quote and purchase systems that make it work. Do not audit every machine model, the full information-network source list, other specialists or farm operations except where a dealer interaction directly depends on them (a quote, a machine asset, a loan, a calibration kit). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as a lead-time tier or the seller conflict is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/equipment-dealer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/quote.ts#equipmentDealerQuote` is the exported ignored-caller-price dealer quote authority.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- The missing-module half of H-1 is resolved: quote.ts#equipmentDealerQuote exists with an ignored-caller-price key list.
- The "advice only returns a message" claim is resolved: get_advice(topic=equipment) persists an EquipmentAdviceRecommendation that buy_machine consumes via recommendationId.
- M-1 is resolved: equipmentDealerQuote is now consumed by buy_machine and the auction/relist tools, not merely exported.
Remaining caveat: EQD-01 remains Medium (the dealer quote is advice-driven and is not the purchase charge authority); the equipment loan prices at the 800 bps prime plus rating spread over 1,095 days; no runtime probe was performed.
