# Prompt: The paid weather service (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `paid_weather_service` information provider**. This is not the whole weather system, a forecast-planning persona, a sensor-calibration review, or an information-source audit of every advisor. The question is whether this **one provider** is simulated end to end: the `paid_weather_service` source with 0.82 accuracy, 0.01 bias, 2,000¢ fee, 0-day lag and 0 owner-hours, the multiplier chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate`, the forecasts, work windows, heat/cold indices and storm/frost alerts it supplies, and the free `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) alternatives. Everything about the service that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where a weather decision directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — advice sources, accuracy/bias, fee, lag, freshness and the multiplier chain.
- `lat.md/weather.md` — daily weather, GDD, rainfall, heat/cold indices, storm and frost alerts.
- `lat.md/precision-agronomy.md`, `lat.md/scheduler.md` — sensors, work windows and how forecasts gate work orders.
- `lat.md/finance.md`, `lat.md/finance-night.md` — the 2,000¢ subscription fee and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — advice tools, schemas, availability and fallbacks.
- `lat.md/scoring.md` — what scoring counts from advice-driven work decisions.
- `lat.md/invariants.md` — advice-state validity across a tick and the year boundary.

From these documents first, understand how the advice surface, the four-phase/365-day clock, the multiplier chain and the public tool schemas are supposed to work, and what a complete weather-service engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and buying weather advice: subscribe for 2,000¢, read the forecast for work windows and heat/cold/storm/frost alerts, and apply `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate` to decide whether to plant, spray or harvest. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this provider works. The agent compares the paid service against the free `extension_bulletin` and `neighbour_coffee`, respects `ADVICE_FRESHNESS_DAYS = 3`, and checks that a forecast actually changes a work decision rather than only a message.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the paid weather service

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these weather-service-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify `paid_weather_service` is in `PUBLISHED_ADVICE_SOURCES` with accuracy 0.82, bias 0.01, fee 2,000¢, lag 0 days and 0 owner-hours, and that `get_advice` / `infoAdviceToolEntries` plus `exportToolSchemas` expose it exactly once. Check the free `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) are distinct alternatives and that no alias collapses them into the paid source.

2. **What it actually does versus what it only records.** Determine whether advice changes a real work decision or only returns a message. Verify the handler produces forecasts and work windows that a work-order gate consumes, that the multiplier chain is applied, and that a low-quality forecast changes a plant/spray/harvest decision rather than only a displayed label.

3. **Best time to engage.** With a 0-day lag and `ADVICE_FRESHNESS_DAYS = 3`, the paid forecast is only useful for three days; best practice is to buy it on the morning of a work window. Check the agent can see the fee, accuracy, freshness and the free alternatives before subscribing and that a stale forecast is rejected.

4. **Worst time to engage and freshness consequences.** Buying a forecast before a multi-day gap, or treating advice beyond three days as current, wastes the 2,000¢ fee and can send a crew into a storm or frost. Check advice freshness is enforced, that a stale report cannot be relabelled fresh, and that a paid forecast does not override the actual weather state.

5. **Booking, lead time and capacity.** Verify subscription is idempotent by day, that the 0-day lag and 0 owner-hours are real, and that repeated calls cannot double-charge 2,000¢ or invent a capacity limit. Check that the free alternatives remain reachable when the paid service is not subscribed.

6. **Pricing and reputation.** Verify the 2,000¢ fee is fixed and not caller-adjustable, that accuracy 0.82 / bias 0.01 and the free alternatives' 0.78 / 0.55 shape quality, and that the multiplier chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate` is computed from state. Check no standing band can mint a free subscription or bypass the fee.

7. **Service quality and gates.** Verify the accuracy/bias draw and each multiplier are applied and that a poor roll or a low sensor multiplier degrades the forecast. Check that heat/cold indices and storm/frost alerts feed a real work-window gate rather than only a notice, and that a false forecast has a defined consequence.

8. **Cancellation, penalties and failure modes.** Verify cancelling or lapsing a subscription has a defined non-destructive outcome and that rejection codes (insufficient cash, wrong phase, stale forecast, duplicate subscription) are specific and recoverable. Check no path charges the fee while dropping the forecast, and that guards leave cash and NAV intact.

9. **Interaction with fields, herds, machines and staff.** Advice touches work-window decisions, sensors and cash, not field or herd biology directly. Verify no hidden dependency on machine capacity beyond the decisions it informs, that reading a forecast does not silently mutate weather state, and that work orders consume the forecast through the documented multiplier path.

10. **Settlement, ledger and NAV.** Verify the 2,000¢ subscription posts once through `postLedgerEntry`, that cash and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it. Check persistence across `runTick` and the year boundary and that no second path recharges the same subscription.

11. **Standing and reputation.** Verify whether subscribing moves any standing or reputation band; if the relationship is standing-neutral, flag it explicitly. Check that any claimed effect has a live caller and that the free alternatives do not silently carry a paid-service reputation bonus.

12. **Profit and repeatability.** Reconcile the 2,000¢ subscription against the value of an avoided weather loss in a fixed-seed season, comparing all three sources; a second subscription period must work with fresh advice and a new freshness clock. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after subscription, advice, work decision and `runTick`, and across the year boundary; that stale, insufficient-cash, wrong-phase and duplicate paths fail safely; and that a fixed-seed 365-day run using the weather service reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — that the paid, bulletin and coffee sources are all exposed once with the stated accuracy, bias, fee, lag and owner-hours.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — that `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate` is applied to the paid forecast and that `ADVICE_FRESHNESS_DAYS = 3` is enforced.
- `src/farmbench/tools/registry.ts#exportToolSchemas` — that the advice schema admits the weather topics and required alternatives with no shadow registration.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry` — that forecasts, heat/cold/storm/frost alerts and the fee are observable and settle once.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that advice state and the fee survive a tick and the year boundary without invariant breach.

## 5. Scope guardrails

Keep scope focused on the paid weather service and the advice systems that make it work. Do not audit the full weather simulation, every sensor model, other information sources in depth or farm operations except where a forecast directly depends on them (a work window, a fee, a freshness clock). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as a multiplier or an alert is advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/paid-weather-service/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/weather.ts#dailyWeather` and `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` are exported weather/frost-gate authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/water-operations.ts`
Resolved (verified in current source; do not re-report as open):
- PW-01 is partly resolved: a fresh paid frost read now blocks harvest via registry-work-orders.ts with FROST_RISK and enablingTool get_advice.
- Idempotency, persisted signal, covered-source fidelity and the zero-cost cash gate are resolved.
Remaining caveat: Storm/heat topics remain ungated (PW-01 residual) and weather reads still create no decision-usable delivered signal (PW-02); no runtime probe was performed.
