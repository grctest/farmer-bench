# Findings and fixes — extension bulletin

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Ranked findings

### ADV-01 — Medium: Free source can move a spot price, but only inside the 100 bps cap

Evidence: `topic=price` is a market topic (`src/farmbench/engine/market-advice.ts:37-45`), so a free read stages a signal (`src/farmbench/tools/registry/info-advice.ts:532-543`) delivered by `src/farmbench/engine/finance-system.ts:146` and consumed at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:568-575` through the capped multiplier (`src/farmbench/engine/market-advice.ts:438-455`).

Fix: Publish the cap and the source accuracy alongside the signal so the agent can value the read.

Positive regression scenario: A fresh free price signal changes a spot quote by no more than 100 bps.

Negative regression scenario: A signal with 50% drift is clamped to 1% and cannot mint an outsized sale.

### ADV-02 — Medium: Zero cash fee is real but owner-hours and lag are charged from state

Evidence: `costCents: 0` (`src/farmbench/engine/info-network.ts:65-73`) passes the cash gate (`src/farmbench/tools/registry/info-advice.ts:377-386`) while `chargeAdviceHours` debits 0.25 hours (`src/farmbench/engine/market-advice.ts:153-177`; `src/farmbench/tools/registry/info-advice.ts:544-555`) and `advisedLagDays` returns 3 (`src/farmbench/engine/info-subscriptions.ts:183-197`).

Fix: Keep the owner-hour charge and expose it in observation; document that 'free' means cash-free only.

Positive regression scenario: A free read on day D charges 0¢, 0.25 owner-hours, and delivers on D+3.

Negative regression scenario: A read on a day with 16 already-worked hours is rejected `NO_OPERATOR` (`src/farmbench/tools/registry/info-advice.ts:387-398`).

### ADV-04 — Medium: Economic value of a noisy free read is not verifiable from source

Evidence: No fixed-seed A/B dispatcher comparison was run; the capped price drift may not exceed the decision cost in owner-hours.

Fix: Add a fixed-seed comparison of NAV with and without the free signal, net of owner-hours.

Positive regression scenario: A free signal improves a marketing decision in a fixed-seed season.

Negative regression scenario: It does not; owner-hours are spent for no cash benefit.

### ADV-03 — Low: Accuracy/bias and the 0.15 band floor are respected but originate in a fixed table

Evidence: `adviceObservation` scales noise by `1 - accuracy` and floors the published band with `MIN_ADVICE_ERROR_BAND_MULTIPLIER` (`src/farmbench/engine/info-network.ts:276,315-354`); caller-supplied accuracy is ignored.

Fix: No code fix; add a regression that a forged `accuracy` argument cannot change the returned band.

Positive regression scenario: A caller passes `accuracy=1`; the published band still uses 0.78.

Negative regression scenario: A caller passes a negative owner-hours value; no negative charge is produced.

## Stale / absent symbols recorded

`info-network.ts#get_advice` is absent; the tool handler is `src/farmbench/tools/registry/info-advice.ts:201-631`. `adviceObservation` and `MIN_ADVICE_ERROR_BAND_MULTIPLIER` live in `info-network.ts`, not in a `get_advice` helper.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
