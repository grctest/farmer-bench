# Honest-advice-reader farmer

Lens: `get_advice` never reveals hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value.

## Overall verdict

**Partially functional.** Truth-withholding is live for the main advice read: `adviceObservation` omits the engine `truth` field and derives `errorBand` only from published accuracy/bias and the reported magnitude, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER`. The error band is deliberately coarse and is never the realized noise draw, so `value ± errorBand` cannot solve for hidden truth. One documented guarantee is broken for weather topics: the read publishes `minTempC` equal to the very truth used to generate the noisy value, letting the exact realized error be reconstructed. Evidence is source-verified only; the fixed-seed season was not re-probed.

- Technical result: advice is exposed, routed and settled through a real handler; truth is stripped from the observation; a Medium leak of the weather truth input remains.
- Economic result: paid advice costs cash and owner hours, subscriptions waive fees, and delivered price signals can move a spot sale inside the published cap. Not re-probed at runtime.

## Stage index

1. [Orientation](./stage-1-orientation.md)
2. [Tool exposure](./stage-2-tool-exposure.md)
3. [Source catalog](./stage-3-source-catalog.md)
4. [Observation shape](./stage-4-observation-shape.md)
5. [Error reconstruction](./stage-5-error-reconstruction.md)
6. [Bias and conflict](./stage-6-bias-and-conflict.md)
7. [Settlement check](./stage-7-settlement-check.md)
8. [Evidence and settlement](./stage-8-evidence-and-settlement.md)

Plus [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
