# Prompt: extension bulletin advice (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `extension_bulletin` free advice source (Extension bulletin, accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours)**. Unlike the hireable experts, this source costs no cash but it is the more accurate but slower free source. The question is whether **this one source** is simulated end to end: published profile, zero-fee access with real owner-hours and lag, seeded noisy advice, persistence and observation.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — Information and advisory sources; Sensors and subscriptions.
- `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md` — Advisory conflicts and market information.
- `lat.md/finance-night.md`, `lat.md/scoring.md` — Owner-hour cost and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — The `get_advice` tool and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for extension bulletin advice is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season reading `extension_bulletin` for advice. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the source, pays the owner-hours, waits the lag, acts on the bounded advice and compares it with the paid sources. The source is priced information state, not a market strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for extension bulletin advice

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these advice source-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and published profile.** The source is `extension_bulletin` (Extension bulletin, accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours, 0¢). Verify `PUBLISHED_ADVICE_SOURCES` loads `extension_bulletin`, that `adviceSource` resolves it and that `get_advice` publishes its id, kind, accuracy, bias, lag and owner hours from state.

2. **Zero-fee access and real cost.** Verify `extension_bulletin` passes the cash gate at 0¢ without a subscription, but still charges 0.25 owner-hours and applies the 3-day lag; a 'free' source that is truly costless is a finding against the published profile.

3. **Advice generation and error band.** Verify `advisorAdvice`/`adviceObservation` and `adviceQualityMultiplier` draw a seeded, bounded noisy recommendation with the published accuracy and bias, and that `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is respected.

4. **Lag and decision value.** Verify advice read on day D is only usable from day D+3, and that an agent acting on stale advice gets a different, observable outcome from one who waits for the lag.

5. **Conflict and disclosure.** Verify `sellsRecommendation: false` is honoured and that the source's conflict status is published alongside the paid advice sources so the agent can compare them.

6. **Observation and persistence.** Verify `AdviceRead` is persisted with the source id, day and bounded advice, and that `buildObservation` discloses the lag, cost and next enabling tool.

7. **Failure modes and recovery.** Enumerate an unknown source id, a caller-forged accuracy, a negative owner-hour charge, a duplicate read and a stale-lag action. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year of `extension_bulletin` reads through owner-hours and the decisions changed, repeat a second season to prove lag and persistence, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#adviceSource`, `#adviceObservation`, `#adviceQualityMultiplier`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER` — that `extension_bulletin` is a seeded, bounded, noisy source.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, `src/farmbench/engine/info-network.ts#rumourItem` — that the free source is exposed once with a complete schema and no subscription gate.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the read, lag and owner-hours survive the tick.

## 5. Scope guardrails

Keep scope on the single `extension_bulletin` advice source and the information it produces. Audit crops, markets and paid subscriptions only where an advice read directly depends on them. A zero-cash source still spends owner-hours and lag; failing to charge/enable those is the gap this prompt exists to expose.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/extension-bulletin/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` is the exported sensor-fidelity authority for published advice bands.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/info-sensors.ts`
Resolved (verified in current source; do not re-report as open):
- No idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands are resolved: adviceRequestKeys, advanceAdviceNight and deliveredSignals are live with a 0.15 band floor.
Remaining caveat: EB-04/EB-05 (owner-hour counter never resets; published accuracy does not bound realized direction) remain High, and EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium; no runtime probe was performed.
