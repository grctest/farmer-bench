# Honest-advice-reader farmer

Lens: `get_advice` never reveals hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value.

## Overall verdict

**Partially functional -> Partially functional** (re-confirmed; no severity change). Truth-withholding is live for the main advice read: `adviceObservation` omits the engine `truth` field and derives `errorBand` only from published accuracy/bias and the reported magnitude, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER`. The error band is deliberately coarse and is never the realized noise draw, so `value ± errorBand` cannot solve for hidden truth. One documented guarantee is broken for weather topics: the read publishes `minTempC` equal to the very truth used to generate the noisy value, letting the exact realized error be reconstructed. Evidence is source-verified only; the fixed-seed season was not re-probed.

## Enhancement pass

Re-verified against current source: confirmed 2 (F1 Medium, F2 Low), corrected 0, invalidated 0, new 1 (NEW-01 Low: owned sensors are not surfaced in the observation infoView - the dangling "F3" reference in stage 1). F1's fix was assessed as incomplete because the same truth input is also published as `forecast.point.tMinC` on the same response; F2's fix is valid and additive. Evidence classes: all source-verified; runtime not re-probed (no dispatcher probe authorized). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary) and [verification.md](./verification.md#enhancement-pass).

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
