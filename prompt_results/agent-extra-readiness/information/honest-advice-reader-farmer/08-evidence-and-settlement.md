# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## What works

- Every advice path is deterministic from `(seed, stream, day, phase, index)` and state (`core/rng.ts#drawUniform`, `rng.ts:209–260`), so a replay reproduces identical tool results. Night delivery (`advanceAdviceNight`, `finance-system.ts:185`) runs on every Night tick and settlement reads only persisted, fresh signals (`adviceSaleDecision`, `market-advice.ts:485–508`).
- Collections are bounded: `MAX_ADVICE_READS = 16` (`info-state.ts:206`), `MAX_PENDING_ADVICE = 24` and `MAX_DELIVERED_ADVICE_SIGNALS = 24` (`market-advice.ts:53–55`), with freshness alerts within `ADVICE_FRESHNESS_WARNING_DAYS = 2` naming `get_advice` (`info-state.ts:263–305`).
- The prior seed leak is gone (F1 resolved): every advice-read id carries a one-way SHA-256 token (`info-state.ts:220–235`), so a 365-day observation history does not disclose the run seed.
- `outcomeToDate` in the observation (`observe.ts:2950–2964`) publishes *resolved, past* forecast `realizedValue`/`error` from persisted records (`observe-alerts.ts#resolvedForecastOutcomes:3393–3424`); these are already-realized public outcomes, not concealed advice truth, and are marked `settlementInput: false`.

## What is broken / leaky

- The guard is leaky by construction (F2): the shared noise coordinate plus an exact published weather truth lets an agent recover other concealed truths from the second read of any same-source topic. A 365-day, advice-heavy season gives ample same-phase multi-topic opportunities; the leak is reachable from the first paid read, not a rare edge case.
- F3/F4 mean two documented weather "decision" signals are mis-wired (provisional frost read consumed; heat never enforced), so the observable evidence contradicts the docs.
- F5 means cash-paid evidence can disappear without a notice, undermining a clean end-of-year audit trail.
- Per operator constraint, **no fixed-seed `--seed 1` dispatcher probe and no tests were run**; this stage's verdict rests on the static chains above, not a replayed season.

## Evidence / live-caller chain

- `core/rng.ts#rngPhaseCoordinate`/`#drawUniform`, `info-advice.ts:581–597`, `market-advice.ts#advanceAdviceNight`, `finance-system.ts:185`, `info-state.ts:206/220–235`. All source-verified.
- Runtime behavior was not re-probed.
