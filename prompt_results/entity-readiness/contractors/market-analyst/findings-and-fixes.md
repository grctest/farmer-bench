# Findings and fixes — market analyst (re-run 3)

All findings were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of the current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

## Ranked findings

### MA-01 — High: Basis / HTA / options / supply-shock / buyer-reputation advice cannot change any settlement

**Evidence (source-verified).** `adviceTopicTruth` grounds all seven topics (`src/farmbench/engine/market-advice.ts:213-284`), but `adviceSalePriceMultiplier` returns 1 unless `signal.topic==='price'` (`market-advice.ts:438-455`) and the cap is `ADVICE_SALE_PRICE_CAP_BPS=100` (:68). `sell_spot` consumes a delivered signal only through this multiplier and appends a memo for other topics (`tools/registry/markets-tool-sell-spot.ts:132-155,568-575`). No HTA/basis/options contract tool consumes a delivered signal. **source-verified**.

**Fix (exact file/symbol).** Add topic-specific settlement bridges in `src/farmbench/engine/market-advice.ts` (e.g. `adviceBasisLockDecision`, `adviceHtaDecision`) consumed by contract tools, or publish `advisoryOnly:true` in `get_advice` data for every non-price topic.

**Positive regression scenario.** A fresh basis/HTA signal referenced by a contract tool changes settled terms and the ledger memo names the signal.

**Negative regression scenario.** An options-topic signal with an extreme value leaves the quote unchanged and no cash moves.

### MA-02 — Medium: Published fixed fee is state-contingent (subscription waiver), not caller-adjustable

**Evidence (source-verified).** Analyst `costCents:50_000` (`info-network.ts:115-123`) is waived to 0 by an active `market_news` subscription (`info-subscriptions.ts#advisedVisitCostCents:165-175`; `info-advice.ts:393-398`). The caller cannot set it; `publishedCostCents` and `subscriptionWaiver` are returned in tool data (:620-622). **source-verified**.

**Fix (exact file/symbol).** Document the waiver in the profile table and keep `coveredBySubscription`/effective `costCents` in `get_advice` data and observation (already partly present at `info-advice.ts:620-622`).

**Positive regression scenario.** Unsubscribed agent is charged exactly 50,000¢ once; subscribed agent is charged 0 and sees a waiver flag.

**Negative regression scenario.** A caller-supplied `costCents` is ignored and cannot reduce the charge.

### MA-03 — Medium: Two freshness clocks are published but not labelled distinctly

**Evidence (source-verified).** `ADVICE_FRESHNESS_DAYS=3` (`info-advice.ts:69`) governs the retained read (`expiresAt`, :530); a delivered signal expires 3 days after `dueAt` (`market-advice.ts:60,299-300,419-421`). With lag 1, the signal is usable D+1..D+4. **source-verified**.

**Fix (exact file/symbol).** Publish both clocks distinctly in tool data and observation, and alert when a scheduled sale lies outside `expiresAt`.

**Positive regression scenario.** A sale on D+2 inside both windows accepts the signal.

**Negative regression scenario.** A sale on D+5 with the same signal is rejected `STALE_ADVICE`.

### MA-04 — Medium: Economic value of a 50,000¢ read cannot be established from source

**Evidence (source-verified cap; economics not verifiable).** `ADVICE_SALE_PRICE_CAP_BPS=100` caps the adjustment at 1% of the engine quote (`market-advice.ts:68,451-454`); no fixed-seed advice-led dispatcher probe was run.

**Fix (exact file/symbol).** Add a fixed-seed A/B regression comparing NAV with and without the analyst signal on the same scripted season.

**Positive regression scenario.** Advice-led sale earns more than the no-advice baseline net of 50,000¢.

**Negative regression scenario.** Advice-led sale is not better; the fee is not recouped.

### MA-05 — Low: Standing-neutral advice relationship must be disclosed explicitly

**Evidence (source-verified).** The `get_advice` description states buying advice is standing-neutral (`info-advice.ts:270`); `adviceTopicTruth` reads a real band (`market-advice.ts:272-281`) but no handler writes `COUNTERPARTY`/`counterpartyKind` standing. **source-verified**.

**Fix (exact file/symbol).** Publish an explicit `standingEffect:'none'` field in `get_advice` data so an agent does not expect a reputation dividend.

**Positive regression scenario.** A buyer-reputation read returns a real band plus an explicit no-effect flag.

**Negative regression scenario.** A caller cannot claim a standing increase from buying advice.

## Now-fixed / resolved items (verified against current source)

- **No idempotency / no Night delivery / no persisted signal — FIXED.** `adviceRequestKeys` dedupe (`info-advice.ts:402-407`), `advanceAdviceNight` via `finance-system.ts:146`, and `deliveredSignals` (`market-advice.ts:368-393`).
- **Missing `sourceId` alias — FIXED.** `stringArgAny(input,'source','sourceId','source_id')` (`info-advice.ts:273`) plus schema fallbacks.
- **Rejection codes registered** in `tool-codes.ts` (`DUPLICATE_ADVICE_REQUEST`, `INVALID_TOPIC`, `STALE_ADVICE`, `UNKNOWN_ID`, `NO_OPERATOR`).
- **Zero-cost read cash gate — FIXED.** Free reads pass at negative cash (`info-advice.ts:409`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seeds 1-3 are referenced only via committed baseline artifacts and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
