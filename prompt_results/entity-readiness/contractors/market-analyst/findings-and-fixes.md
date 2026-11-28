# Findings and fixes — market analyst

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### MA-01 — High: Basis / HTA / options / supply-shock / buyer-reputation advice cannot change any settlement

Evidence: `adviceTopicTruth` grounds all seven topics (`src/farmbench/engine/market-advice.ts:213-284`), but `adviceSalePriceMultiplier` returns 1 unless `signal.topic==='price'` (`market-advice.ts:438-455`); `sell_spot` appends only a memo for other topics (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:148-155`) and applies the multiplier at `:568-575`. No HTA/basis contract tool consumes a delivered signal. **source-verified**.

Fix: Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by contract tools, or publish `advisoryOnly:true` in `get_advice` data for every non-price topic.

Positive regression scenario: A fresh basis/HTA signal referenced by a contract tool changes settled terms and the ledger memo names the signal.

Negative regression scenario: An options-topic signal with an extreme value leaves the quote unchanged and no cash moves.

### MA-02 — Medium: Published fixed fee is state-contingent (subscription waiver), not caller-adjustable

Evidence: Analyst `costCents:50_000` (`src/farmbench/engine/info-network.ts:115-123`) is waived to 0 by an active `market_news` subscription (`src/farmbench/engine/info-subscriptions.ts:164-175`; `src/farmbench/tools/registry/info-advice.ts:361-366`). Caller cannot set it. **source-verified**.

Fix: Document the waiver in the profile table; keep `coveredBySubscription` and effective `costCents` in `get_advice` data (already partly present at `info-advice.ts:322-329,588-590`).

Positive regression scenario: Unsubscribed agent is charged exactly 50,000¢ once; subscribed agent is charged 0 and sees a waiver flag.

Negative regression scenario: A caller-supplied `costCents` is ignored and cannot reduce the charge.

### MA-03 — Medium: Two freshness clocks are published but not labelled distinctly

Evidence: `ADVICE_FRESHNESS_DAYS=3` (`src/farmbench/tools/registry/info-advice.ts:68`) governs the retained read; a delivered signal expires 3 days after `dueAt` (`src/farmbench/engine/market-advice.ts:60,299-300,419-421`). With lag 1 the signal is usable D+1..D+4. **source-verified**.

Fix: Publish both clocks distinctly in tool data and observation and alert when a scheduled sale lies outside `expiresAt`.

Positive regression scenario: A sale on D+2 inside both windows accepts the signal.

Negative regression scenario: A sale on D+5 with the same signal is rejected `STALE_ADVICE`.

### MA-04 — Medium: Economic value of a 50,000¢ read cannot be established from source

Evidence: `ADVICE_SALE_PRICE_CAP_BPS=100` (`src/farmbench/engine/market-advice.ts:68`) caps the adjustment at 1% of the engine quote; no fixed-seed advice-led dispatcher probe was run. **source-verified** cap; economics **not verifiable**.

Fix: Add a fixed-seed A/B regression comparing NAV with and without the analyst signal on the same scripted season.

Positive regression scenario: Advice-led sale earns more than the no-advice baseline net of 50,000¢.

Negative regression scenario: Advice-led sale is not better; the fee is not recouped.

### MA-05 — Low: Standing-neutral advice relationship must be disclosed explicitly

Evidence: The `get_advice` description states buying advice is standing-neutral (`src/farmbench/tools/registry/info-advice.ts:239`); `adviceTopicTruth` reads a real band (`market-advice.ts:272-281`) but no handler caller writes `COUNTERPARTY`/`counterpartyKind` standing. **source-verified**.

Fix: Publish an explicit `standingEffect:'none'` field in `get_advice` data so an agent does not expect a reputation dividend.

Positive regression scenario: A buyer-reputation read returns a real band plus an explicit no-effect flag.

Negative regression scenario: A caller cannot claim a standing increase from buying advice.

## Now-fixed / resolved items (verified against current source)

- Earlier claims of no idempotency, no Night delivery and no persisted signal are **fixed**: `adviceRequestKeys` dedupe (`info-advice.ts:367-376`), `advanceAdviceNight` via `finance-system.ts:146`, and `deliveredSignals` (`market-advice.ts:368-393`).
- Missing `sourceId` alias is **fixed**: `stringArgAny(input,'source','sourceId','source_id')` at `info-advice.ts:242` plus schema fallbacks (`input-schema-fallbacks.ts:173,843`).
- Rejection codes are registered in `tool-codes.ts` (`DUPLICATE_ADVICE_REQUEST`, `INVALID_TOPIC`, `STALE_ADVICE`, `UNKNOWN_ID`, `NO_OPERATOR`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
