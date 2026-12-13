# Stage 4 — Weighting change

Does changing a standing band actually change the advice weighting, not just the displayed
text?

**No.** Changing the band changes:

- the qualifier sentence and its embedded `weight` number (`engine/advisories.ts:85-91`);
- the returned `standing` and `standingWeight` fields (`advisories.ts:106-112`).

It does not change:

- the advice line selection (`cashBand` only, `advisories.ts:92-105`);
- any paid advice observation: `adviceObservation` uses source accuracy/bias, noise and a
  sensor/subscription fidelity multiplier (`engine/info-network.ts:445-484`), never the
  standing band;
- any price, sale cap, error band, source choice or work-order gate.

## Why this matters

The prompt's premise is that standing is a trust signal that changes how much an advisor's
advice is trusted. In the code the "weight" is a presentation multiplier. An agent that
sees `appliedWeighting: 1.5` may reasonably infer the advice was discounted or tightened,
but nothing was. That is a misleading signal, worse than no signal.

## How it could be made real

If the intent is trust-weighted advice, the weight should enter a decision: e.g. scale the
error band (`errorBand / weight`), choose among conflicting sources
(`adviceConflictDiscount`), gate a paid read's `decisionUsable` flag, or adjust the
`ADVICE_SALE_PRICE_CAP_BPS` band. Each of those is a real settlement-adjacent effect and
would have to be documented and tested. Otherwise, delete `STANDING_WEIGHT` and the
"appliedWeighting" field and report the band as plain credit status.

**Runtime not re-probed.**
