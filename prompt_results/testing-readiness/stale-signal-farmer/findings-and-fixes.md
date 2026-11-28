# Findings and fixes — stale-signal farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No finding from the prior pass has been fixed since** — all three remain open.

## Medium — published advice band can understate realized error by >2× (OPEN)

**Evidence (runtime-probed + source-verified):** re-run this pass: `adviceObservation('market_analyst', 512.34, -0.73, 0.15)` → `value 413.97`, `errorBand 46.75`, realized error `98.37`. The docstring at `src/farmbench/engine/info-network.ts:295` still calls `errorBand` a "coarse upper bound on plausible error". The formula at `:339-344` uses only `|bias| + spread`, reported magnitude, `1.5` and fidelity — it ignores the realized `noise` argument, which is available in scope. With `bias=0.1`, `spread=0.4`, fidelity `0.15`, the omitted noise term can contribute up to `0.4 × 512.34 × 0.15 ≈ 30.7`, on top of the `51.2` bias term.

**Impact:** an agent that trusts the published band as an upper bound will over-weight a noisy signal; the benchmark documents a guarantee the engine does not provide. Information-honesty defect, not a truth leak.

**Fix:** in `src/farmbench/engine/info-network.ts#adviceObservation`, derive the bound from the same envelope that produces `value` (include a documented constant dominating the maximum `|noise|` the caller can draw), or rename the field/docstring to `publishedErrorScale` and drop the "upper bound" claim. Add a seeded-sweep assertion that `|value − truth| <= errorBand` for every `PUBLISHED_ADVICE_SOURCES` entry, keeping the 0.25-unit bucket rounding.

## Design — forged-reference rejection is not in the dispatcher (OPEN)

**Evidence (source-verified):** a read of `src/farmbench/runner/dispatcher.ts#invokeTool` this pass found no `signalRef`/`adviceSaleDecision` handling. The gate is `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (`:400-423`), called by `tools/registry/info-advice.ts` and `tools/registry/markets-tool-sell-spot.ts`, returning `UNKNOWN_ID`/`STALE_ADVICE` as handler result codes.

**Impact:** stale citation; an auditor following prompt §4 alone would conclude the gate is absent.

**Fix:** update the prompt/doc cross-reference to the two handlers and `adviceSaleDecision`; optionally add a boundary test asserting a forged ref returns `UNKNOWN_ID` from both `get_advice` and `sell_spot`.

## Design — cap constant has no calibration-table entry (OPEN)

**Evidence (source-verified):** `src/farmbench/engine/market-advice.ts:68` `ADVICE_SALE_PRICE_CAP_BPS = 100` is a literal. A search of `src/farmbench/validity/` this pass found no reference to it, though `lat.md/marketing-channels.md#Advice-led spot decisions` publishes 100 bps.

**Impact:** a future calibration change can make 1% economically wrong without a gate catching drift.

**Fix:** register the cap in the calibration registry with a published band, or document an explicit exclusion in `CALIBRATION_DEVIATION_REVIEWS`.

## Verified guards (not findings)

- 100 bps cap applied to the engine quote only — `market-advice.ts#adviceSalePriceMultiplier` (source-verified).
- 3-day freshness with `UNKNOWN_ID`/`STALE_ADVICE` — `market-advice.ts#adviceSaleDecision` (source-verified).
- 0.15 noise floor at three independent layers; 10 stacked weather stations probed at exactly `0.15` this pass (runtime-probed).
- Band derivation never uses the realized noise draw; exact truth reconstruction failed in the probed case (runtime-probed).

## Now-fixed items

None. All three findings remain open against the current tree.
