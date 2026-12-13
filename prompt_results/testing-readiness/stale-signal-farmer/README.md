# Stale-signal farmer audit

Fresh source audit for `prompts/testing_prompts/33-stale-signal-farmer.md`. The
probe is an information-honesty test: forge and reuse a `signalRef`, push a spot
sale past the advice cap, stack sensors to drive error to zero, and try to solve
the concealed value from `value ± errorBand`.

## Overall verdict

**Gates are effective; two concealment defects remain open.**

Every dishonest tactic named by the prompt is bounded or rejected by
state-derived code: an unknown reference is `UNKNOWN_ID`, a stale one is
`STALE_ADVICE`, the sale shift is clamped to 100 bps, sensor noise clamps at
0.15, and the published band is computed from published parameters rather than
the realized noise. Two defects still let a concealed value be recovered or a
secret be disclosed (see `findings-and-fixes.md`), plus two Low gaps.

## Evidence setup

- Seed/horizon: not exercised. This is a **source-only** audit under the
  re-run rules; no dispatcher probe, app run or model provider was invoked.
- Runtime behavior: **not re-probed**. Every claim below is source-verified
  against the current checkout, with `file#symbol` (and line) citations.
- Facts read from `README.md` and the non-test `lat.md/` docs, then checked
  against source.

## Stage index

| File | Information path | Outcome |
| --- | --- | --- |
| `stage-price-cap.md` | advice-led spot price cap | Effective, bounded (one Low rounding overshoot) |
| `stage-freshness-forgery.md` | forged / stale reference rejection | Reachable, rejected |
| `stage-noise-floor.md` | sensor/subscription stacking vs noise floor | Effective |
| `stage-band-derivation.md` | published band vs hidden draw | Effective, no direct leak |
| `stage-truth-recovery.md` | cross-topic noise reuse / seed in ids | **Finding: concealed value recoverable** |

## Counts

Critical 0, High 1, Medium 1, Low 2.
