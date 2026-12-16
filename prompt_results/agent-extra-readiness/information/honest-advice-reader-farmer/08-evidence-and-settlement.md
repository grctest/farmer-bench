# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## What works

- Every advice path is deterministic from `(seed, stream, day, phase, index)` and state, so a replay reproduces identical tool results; the Night delivery and expiry path is exercised by `advanceAdviceNight` on every Night tick.
- Retained reads are bounded at `MAX_ADVICE_READS = 16`, pending requests and delivered signals at 24 each, and the observation publishes expiry alerts within two days (`ADVICE_FRESHNESS_WARNING_DAYS`), naming `get_advice` as the enabling tool (`info-state.ts#adviceAlerts`).

## What is broken or missing

- The guard is leaky: the raw run seed is in every read id (F1), and a published weather truth plus the shared noise coordinate recovers hidden truths (F2). Both are reachable from the first paid read of a season, so a 365-day run gives the agent ample opportunity.
- Paid pending requests and delivered signals are evicted by `slice(-MAX_PENDING_ADVICE)` (`info-advice.ts` lines ~707–722) and `slice(-MAX_DELIVERED_ADVICE_SIGNALS)` (`market-advice.ts` lines ~439–446) after cash was charged, so evidence can disappear without a notice (F5).

## Evidence

- Source-verified: bounded collections and Night caller. No full-year run was executed in this audit (no live provider; the rule allows at most one targeted test, and none was indispensable).
