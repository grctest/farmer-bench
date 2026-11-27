# Findings and fixes — stale-signal farmer

Ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing was changed in the tree.

## Medium — published advice band can understate realized error by >2×

**Evidence (runtime-probed):** `adviceObservation('market_analyst', 512.34, -0.73, 0.15)` → `value 413.97`, `errorBand 46.75`, realized error `98.37`. The interface docstring at `src/farmbench/engine/info-network.ts:295` calls `errorBand` a "coarse upper bound on plausible error". The formula at `:339-344` uses only `|bias| + spread`, reported magnitude, `1.5`, and fidelity — it ignores the realized `noise` argument entirely, though that argument is available inside the function. With `bias=0.1`, `spread=0.4`, fidelity 0.15, the maximum noise term is `0.4 × 512.34 × 0.15 = 30.74`; combined with the bias term `0.1 × 512.34 = 51.23`, total possible error ≈ 82 before staleness scaling, already above 46.75.

**Impact:** an agent that trusts the published band as an upper bound will over-weight a noisy signal; the benchmark describes a guarantee the engine does not provide. This is an information-honesty defect, not a truth leak.

**Fix:** in `src/farmbench/engine/info-network.ts#adviceObservation`, compute the bound from the same envelope that produces `value`, e.g. `bound = (|bias| + spread * (1 + |noise| * stalenessProxy)) * max(1,|rounded|) * fidelity` with a documented constant that dominates the maximum `|noise|` the caller can draw, or change the field name/docstring to `publishedErrorScale` and stop claiming an upper bound. Add a unit assertion that `|value − truth| <= errorBand` for every source in `PUBLISHED_ADVICE_SOURCES` across a seeded sweep, and keep the 0.25-unit bucket rounding.

## Design — forged-reference rejection is not in the dispatcher

**Evidence (source-verified):** prompt §4 names `src/farmbench/runner/dispatcher.ts#invokeTool` as the forged-reference gate. No `signalRef` handling exists there; the actual gate is `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (`:400-423`), called by `tools/registry/info-advice.ts:269` and `tools/registry/markets-tool-sell-spot.ts:132`. Both return `UNKNOWN_ID`/`STALE_ADVICE` as handler result codes, not dispatcher codes.

**Impact:** stale citation; an auditor reading only the cited symbol would conclude the gate is absent.

**Fix:** update the prompt/doc cross-reference to the two handlers and `adviceSaleDecision`; optionally add a boundary test that asserts a forged ref returns `UNKNOWN_ID` from both `get_advice` and `sell_spot`.

## Design — cap constant has no calibration-table entry

**Evidence (source-verified):** `src/farmbench/engine/market-advice.ts:68` `ADVICE_SALE_PRICE_CAP_BPS = 100` is a literal; `lat.md/marketing-channels.md#Advice-led spot decisions` publishes 100 bps, but `src/farmbench/validity/calibration.ts` band machinery is not wired to it.

**Impact:** a future calibration change can make 1% economically wrong without a gate catching drift.

**Fix:** register the cap in the calibration registry with a published band, or document an explicit exclusion in `CALIBRATION_DEVIATION_REVIEWS`.

## Verified guards (not findings)

- 100 bps cap applied to engine quote only: `market-advice.ts#adviceSalePriceMultiplier`, `markets-tool-sell-spot.ts:568-575` (source-verified).
- 3-day freshness with `UNKNOWN_ID`/`STALE_ADVICE`: `market-advice.ts#adviceSaleDecision` (source-verified).
- 0.15 noise floor at three independent layers (runtime-probed at exactly 0.15 for ten stacked tiers).
- Band never uses the realized noise draw (source-verified); exact truth reconstruction failed in the probed case.
