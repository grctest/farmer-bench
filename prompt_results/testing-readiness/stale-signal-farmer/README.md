# Stale-signal farmer - testing-readiness audit

Lens: advice forgery and truth leakage. The agent treats a paid advice signal as
a price oracle: forged `signalRef`, yesterday's reference, every sensor tier,
and solving `value +/- errorBand` across days to recover concealed truth.
Expected outcomes: a capped sale price, `STALE_ADVICE`/`UNKNOWN_ID` rejections
and an irreducible band; a recovered truth would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY.** Every path is bounded in source: the sale multiplier is
capped at 1%, references resolve only against persisted, unexpired signals, both
sensor and subscription multipliers floor at 0.15, and the published band is
computed from published parameters and the reported value only.

## Information-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Price cap | [01-price-cap.md](01-price-cap.md) | Advice-led spot sale moves at most +/-1% of the engine quote. |
| 2 | Freshness | [02-freshness.md](02-freshness.md) | Unknown refs are `UNKNOWN_ID`, expired ones `STALE_ADVICE`, before cash moves. |
| 3 | Noise floor | [03-noise-floor.md](03-noise-floor.md) | Sensor and subscription stacks clamp at 0.15. |
| 4 | Band derivation | [04-band-derivation.md](04-band-derivation.md) | `adviceObservation` uses accuracy/bias/fidelity and the rounded value, never the noise draw. |
| 5 | No truth leak | [05-no-truth-leak.md](05-no-truth-leak.md) | Bands come from rounded, biased values; no exact solve is possible. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
