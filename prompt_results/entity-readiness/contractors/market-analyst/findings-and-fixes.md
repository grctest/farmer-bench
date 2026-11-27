# Findings and fixes — market analyst

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Ranked findings

### ADV-01 — High: Basis / HTA / options / supply-shock / buyer-reputation advice cannot change any settlement

Evidence: `adviceTopicTruth` grounds all seven topics (`src/farmbench/engine/market-advice.ts:213-284`), but `adviceSalePriceMultiplier` returns 1 unless `signal.topic === 'price'` (`src/farmbench/engine/market-advice.ts:442-447`); `sell_spot` only appends a memo for other topics (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:148-155`) and applies the multiplier at `:568-575`. No HTA/basis contract tool consumes a delivered signal.

Fix: Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by the HTA/basis contract tools, or publish `advisoryOnly: true` in `get_advice` data for every non-price topic.

Positive regression scenario: A fresh basis/HTA signal referenced by a contract tool changes settled terms and the ledger memo names the signal.

Negative regression scenario: An options-topic signal with an extreme value leaves the spot/contract quote unchanged and no cash moves.

### ADV-02 — Medium: Published fixed fee is state-contingent (subscription waiver), not caller-adjustable

Evidence: Analyst `costCents: 50_000` (`src/farmbench/engine/info-network.ts:115-123`) is waived to 0 by an active `market_news` subscription (`src/farmbench/engine/info-subscriptions.ts:32-45,165-175`; `src/farmbench/tools/registry/info-advice.ts:361-366`). Caller cannot set it; the waiver is state-derived.

Fix: Publish `coveredBySubscription` and effective `costCents` (partially present at `src/farmbench/tools/registry/info-advice.ts:322-329,588-590`) and document the waiver in the profile table.

Positive regression scenario: Unsubscribed agent is charged exactly 50,000¢ once; subscribed agent is charged 0 and sees a waiver flag.

Negative regression scenario: A caller-supplied `costCents` is ignored and cannot reduce the charge.

### ADV-03 — Medium: Signal usable window is shorter than the advertised freshness window

Evidence: `ADVICE_FRESHNESS_DAYS = 3` (`src/farmbench/tools/registry/info-advice.ts:68`) applies to the retained read, while a delivered signal expires 3 days after `dueAt` (`src/farmbench/engine/market-advice.ts:299-300,60`). With lag 1 the signal is usable only days D+1..D+4; a sale outside that window gets no benefit.

Fix: Publish both clocks distinctly in tool data and observation; alert when a scheduled sale lies outside `expiresAt`.

Positive regression scenario: A sale on D+2 inside both windows accepts the signal.

Negative regression scenario: A sale on D+5 with the same signal is rejected `STALE_ADVICE` (`src/farmbench/engine/market-advice.ts:419-421`).

### ADV-04 — Medium: Economic value of a 50,000¢ read cannot be established from source

Evidence: `ADVICE_SALE_PRICE_CAP_BPS = 100` (`src/farmbench/engine/market-advice.ts:68`) caps the price adjustment at 1% of the engine quote (`src/farmbench/engine/market-advice.ts:449-455`); no fixed-seed advice-led dispatcher probe was run.

Fix: Add a fixed-seed A/B regression comparing NAV with and without the analyst signal on the same scripted season.

Positive regression scenario: Advice-led sale earns more than the no-advice baseline net of 50,000¢.

Negative regression scenario: Advice-led sale is not better; the fee is not recouped.

### ADV-05 — Low: Prior audit deliverables are stale relative to current source

Evidence: The 2025-11-25 market-analyst audit claimed no idempotency, no Night delivery, no persisted signal and a missing `sourceId` alias; current `src/farmbench/tools/registry/info-advice.ts:213-237,367-376,532-543` and `src/farmbench/engine/finance-system.ts:146` implement all of them.

Fix: Refresh deliverables from current source (this audit) rather than relying on dated artifacts.

Positive regression scenario: A fresh audit reproduces `DUPLICATE_ADVICE_REQUEST` and a Night-delivered signal from the current tree.

Negative regression scenario: A test asserting the old 'no idempotency' behaviour fails against current source.

## Stale / absent symbols recorded

Stale symbol: `info-network.ts#get_advice` does not exist; the only `get_advice` implementation is `src/farmbench/tools/registry/info-advice.ts:201-631`. The 2025-11-25 prior audit's claims of no idempotency, no Night delivery and no persisted signal are historical and contradicted by `src/farmbench/tools/registry/info-advice.ts:367-376,532-543` and `src/farmbench/engine/finance-system.ts:146`.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
