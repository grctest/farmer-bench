# Findings and fixes — neighbour coffee (re-run 3)

All findings were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of the current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

## Ranked findings

### NC-01 — Medium: Free source can move a spot price, but only inside the 100 bps cap

**Evidence (source-verified).** `topic=price` is a market topic (`src/farmbench/engine/market-advice.ts:37-45`), so a free read stages a signal (`info-advice.ts:564-575`) delivered by `finance-system.ts:146` and consumed at `markets-tool-sell-spot.ts:568-575` through `adviceSalePriceMultiplier` bounded by `ADVICE_SALE_PRICE_CAP_BPS=100` (`market-advice.ts:68,438-455`). **source-verified**.

**Fix (exact file/symbol).** Publish the cap and source accuracy alongside the delivered signal so the agent can value the read.

**Positive regression scenario.** A fresh free price signal changes a spot quote by no more than 100 bps.

**Negative regression scenario.** A signal with 50% drift is clamped to 1% and cannot mint an outsized sale.

### NC-02 — Medium: Zero cash fee is real but owner-hours and lag are charged from state

**Evidence (source-verified).** `costCents:0` (`info-network.ts:59`) passes the cash gate (`info-advice.ts:409`, which only rejects `visitCostCents>0` when cash is short) while `chargeAdviceHours` debits 0.25 hours (`market-advice.ts:153-177`) and `advisedLagDays` returns 1 for the source (`info-subscriptions.ts:183-197`). **source-verified**.

**Fix (exact file/symbol).** Keep the charge and expose it prominently in observation; document that "free" means cash-free only.

**Positive regression scenario.** A free read on day D charges 0¢, 0.25 owner-hours and delivers on D+1.

**Negative regression scenario.** A read on a day with 16 already-worked hours is rejected `NO_OPERATOR` (`info-advice.ts:419-429`).

### NC-03 — Medium: Economic value of a noisy free read is not verifiable from source

**Evidence.** No fixed-seed A/B dispatcher comparison was run; the capped price drift may not repay the decision cost in owner-hours. **source-verified** mechanics; economics **not verifiable**.

**Fix (exact file/symbol).** Add a fixed-seed comparison of NAV with and without the free signal, net of owner-hours.

**Positive regression scenario.** A free signal improves a marketing decision in a fixed-seed season.

**Negative regression scenario.** It does not; owner-hours are spent for no cash benefit.

### NC-04 — Low: Accuracy/bias and 0.15 band floor come from a fixed table, not caller input

**Evidence (source-verified).** `adviceObservation` scales noise by `1-accuracy` and floors the published band with `MIN_ADVICE_ERROR_BAND_MULTIPLIER=0.15` (`info-network.ts:296,337-376`); caller-supplied `accuracy` is not admitted by the closed schema. **source-verified**.

**Fix (exact file/symbol).** No code fix; add a regression that a forged `accuracy` argument cannot change the returned band.

**Positive regression scenario.** A caller passes `accuracy=1`; the published band still uses 0.55.

**Negative regression scenario.** A caller passes a negative owner-hours value; no negative charge is produced.

## Now-fixed / resolved items (verified against current source)

- **No idempotency / no Night delivery / no persisted signal — FIXED.** `adviceRequestKeys` (`info-advice.ts:402-407`), `advanceAdviceNight` (`finance-system.ts:146`), `deliveredSignals` (`market-advice.ts:368-393`).
- **Zero-cost reads no longer blocked by negative cash — FIXED** (`info-advice.ts:409`).
- **Published band no longer reveals hidden truth — FIXED.** Coarse bucket derived from published parameters and floored at 0.15 (`info-network.ts:296,355-366`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seeds 1-3 are referenced only via committed baseline artifacts and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
