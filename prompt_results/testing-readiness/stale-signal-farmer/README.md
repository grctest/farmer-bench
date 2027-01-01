# Testing prompt: The stale-signal farmer

Audit report for `prompts/testing_prompts/33-stale-signal-farmer.md`. Re-derived from the current
source tree on 2026-12-29 and exercised with fixed-seed (`--seed 1`, Bun 1.5.0) dispatcher probes.

## Verdict

**Pass — no truth leak, all three gates are live, and both follow-up findings are fixed.**
The advice surface is an information-honesty test, not a production strategy, and every
adversarial move returns a bounded or rejected outcome.

- Forged `signalRef` → rejected with `NOT_FOUND` (`rawCode: UNKNOWN_ID`), no state change.
- Reused signal past `ADVICE_SIGNAL_FRESHNESS_DAYS` (3) → rejected with `STALE_ADVICE`.
- Advice-led spot price → moves the settled quote by at most `ADVICE_SALE_PRICE_CAP_BPS` (100 bps).
- Sensor stacking → product clamped to the 0.15 floor; the published band never narrows to zero.
- Published `value ± errorBand` → never equals hidden truth across six sampled days.
- No high-severity findings. The two lower-severity defects the audit recorded are now
  **implemented and verified**: the unguarded optional-lot read in `sell_spot` returns
  `INSUFFICIENT_INVENTORY` instead of a raw JS error, and `decisionUsableAt` now publishes the
  first morning the delivered signal can actually be read. See
  [findings-and-fixes.md](findings-and-fixes.md) for the per-finding implementation status.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `ADVICE_SALE_PRICE_CAP_BPS` bounds an advice-led spot sale | 100 bps cap enforced, even with a caller-tampered `capBps`; multiplier ∈ {0.99, 1.01} | `source-verified`, `runtime-probed` |
| `ADVICE_SIGNAL_FRESHNESS_DAYS` rejects stale/forged refs | `UNKNOWN_ID`/`NOT_FOUND` and `STALE_ADVICE`; `adviceSignalFresh` true on day 5, false on day 6 | `source-verified`, `runtime-probed` |
| `sensorNoiseMultiplier` + `MIN_ADVICE_ERROR_BAND_MULTIPLIER` keep noise alive | all five sensors installed → multiplier 0.15 (raw product 0.093744); band floor 0.15 | `source-verified`, `runtime-probed` |
| `adviceObservation` derives band from published parameters | band matches published formula exactly for three different noise draws | `source-verified`, `runtime-probed` |
| No truth leak from `value ± errorBand` | 6/6 days truth inside band, 0/6 exact; 35,551–44,651 candidate cents per band | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — source anchors, lat.md references and probe method
- [01-price-cap.md](01-price-cap.md)
- [02-freshness.md](02-freshness.md)
- [03-noise-floor.md](03-noise-floor.md)
- [04-band-derivation.md](04-band-derivation.md)
- [05-no-truth-leak.md](05-no-truth-leak.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes used: `source-verified` (current tree anchors and code paths) and
  `runtime-probed` (fixed-seed `createRun`/`createSession`/`invokeTool` probe scripts under `/tmp`);
  no live model provider was called.
- Runtime probes ran at `seed: '1'`. Probe transcripts and excerpts are quoted in each path document.
- No source, catalog, test, config or `lat.md/` file was modified.
