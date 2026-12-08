# Stale-signal farmer audit

Index and overall verdict for the information-honesty probe (prompt
`prompts/testing_prompts/33-stale-signal-farmer.md`). The probe forges and
reuses a `signalRef`, pushes a spot sale past the advice cap, stacks sensors to
drive error to zero, and tries to solve hidden truth from `value ± errorBand`.

## Overall verdict

**Fully functional -> Fully functional (unchanged by the enhancement pass).**

> Enhancement pass: 2 confirmed, 0 corrected, 0 invalidated, 0 new. Re-verified against current source on 2026-12-08; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

Every dishonest tactic named by the prompt is either
bounded or rejected by state-derived engine code: a forged reference is
`UNKNOWN_ID`, a stale one is `STALE_ADVICE`, the price shift is clamped to
100 bps, sensor noise clamps at 0.15, and the published band is derived from
source parameters rather than the noise draw. Two Low-severity disclosure
gaps remain (see `findings-and-fixes.md`); neither leaks truth or mints cash.

## Technical vs economic result

- Technical: gates are live and shared (`adviceSaleDecision`,
  `adviceSalePriceMultiplier`, `sensorNoiseMultiplier`, `adviceObservation`).
- Economic: the only way a signal moves settlement is a *fresh, persisted,
  price-topic* signal, and then by at most ±1% of the engine quote. No path
  lets a caller supply the value, band, multiplier or cap.

## Stage index

| File | Information path | Gate outcome |
| --- | --- | --- |
| `stage-price-cap.md` | advice-led spot price cap | Effective, bounded |
| `stage-freshness-forgery.md` | forged / stale reference rejection | Reachable, rejected |
| `stage-noise-floor.md` | sensor stacking vs noise floor | Effective |
| `stage-band-derivation.md` | published band vs hidden draw | Effective, no leak |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime "not re-probed": no dispatcher probe was authorized and no
model provider was invoked. All evidence is **source-verified** unless marked
otherwise.
