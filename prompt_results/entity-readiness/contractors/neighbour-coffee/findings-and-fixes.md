# Findings and fixes — neighbour coffee

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### NC-01 — Medium: Free source can move a spot price, but only inside the 100 bps cap

Evidence: `topic=price` is a market topic (`src/farmbench/engine/market-advice.ts:37-45`), so a free read stages a signal (`info-advice.ts:532-543`) delivered by `finance-system.ts:146` and consumed at `markets-tool-sell-spot.ts:568-575` through the capped multiplier (`market-advice.ts:438-455`). **source-verified**.

Fix: Publish the cap and source accuracy alongside the delivered signal so the agent can value the read.

Positive regression scenario: A fresh free price signal changes a spot quote by no more than 100 bps.

Negative regression scenario: A signal with 50% drift is clamped to 1% and cannot mint an outsized sale.

### NC-02 — Medium: Zero cash fee is real but owner-hours and lag are charged from state

Evidence: `costCents:0` (`src/farmbench/engine/info-network.ts:59`) passes the cash gate (`info-advice.ts:377-386`) while `chargeAdviceHours` debits 0.25 hours (`market-advice.ts:152-177`) and `advisedLagDays` returns 1 (`info-subscriptions.ts:183-197`). **source-verified**.

Fix: Keep the charge and expose it prominently in observation; document that 'free' means cash-free only.

Positive regression scenario: A free read on day D charges 0¢, 0.25 owner-hours and delivers on D+1.

Negative regression scenario: A read on a day with 16 already-worked hours is rejected `NO_OPERATOR`.

### NC-03 — Medium: Economic value of a noisy free read is not verifiable from source

Evidence: No fixed-seed A/B dispatcher comparison was run; the capped price drift may not exceed the decision cost in owner-hours. **source-verified** mechanics; economics **not verifiable**.

Fix: Add a fixed-seed comparison of NAV with and without the free signal, net of owner-hours.

Positive regression scenario: A free signal improves a marketing decision in a fixed-seed season.

Negative regression scenario: It does not; owner-hours are spent for no cash benefit.

### NC-04 — Low: Accuracy/bias and 0.15 band floor come from a fixed table, not caller input

Evidence: `adviceObservation` scales noise by `1-accuracy` and floors the published band with `MIN_ADVICE_ERROR_BAND_MULTIPLIER` (`src/farmbench/engine/info-network.ts:276,315-354`); caller-supplied accuracy is ignored. **source-verified**.

Fix: No code fix; add a regression that a forged `accuracy` argument cannot change the returned band.

Positive regression scenario: A caller passes `accuracy=1`; the published band still uses 0.55.

Negative regression scenario: A caller passes a negative owner-hours value; no negative charge is produced.

## Now-fixed / resolved items (verified against current source)

- Earlier claims of no idempotency, no Night delivery and no persisted signal are **fixed**: `adviceRequestKeys`, `advanceAdviceNight` via `finance-system.ts:146`, `deliveredSignals`.
- Zero-cost reads are no longer blocked by negative cash (`info-advice.ts:377-386`) — fixed.
- The published band can no longer reveal hidden truth: it is derived from published parameters and floored at 0.15 (`info-network.ts:276,335-344`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
