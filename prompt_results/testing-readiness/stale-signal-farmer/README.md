# Stale-signal farmer - report index

Information-honesty audit of the advice signal path: forged/stale `signalRef`, the
advice-led spot price cap, sensor-based noise reduction, error-band derivation, and
whether `value ± errorBand` can be solved for hidden truth. Re-run against the current
source tree; the previous report was used only as a lead and has been replaced.

## Verdict

- **Technical:** PASS on the named gates. Forged and undelivered references are rejected
  before any cash moves (`NOT_FOUND` / raw `UNKNOWN_ID`); a delivered signal stays fresh
  through its expiry day inclusive and returns `STALE_ADVICE` the next day; the sale price
  multiplier is hard-capped at ±100 bps; sensor and band multipliers floor at 0.15; the
  band is a function of published parameters and the reported value only.
- **Economic:** PASS on cap and freshness, but one **High** information leak remains: the
  advice noise draw is keyed by source/day/phase only, not by topic or subject, so a
  public-truth read (price) and a hidden-truth read (yield) from the same source on the
  same day share the exact same noise. Runtime-probed identical noise
  `-0.2796550085290731` for both. Hidden yield truth is then algebraically recoverable.

## Findings by severity

| Id | Severity | Summary |
|---|---|---|
| SS-1 | High | Cross-topic noise reuse leaks hidden yield truth |
| SS-2 | Low | Error-band scale jumps discontinuously at \|value\| = 1 |
| SS-3 | Info | Price cap is clamped twice; no bypass, but two owners |

Full detail in [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| File | Surface |
|---|---|
| [01-price-cap.md](01-price-cap.md) | `ADVICE_SALE_PRICE_CAP_BPS` applied to a spot sale |
| [02-freshness.md](02-freshness.md) | `ADVICE_SIGNAL_FRESHNESS_DAYS`, forged and stale references |
| [03-noise-floor.md](03-noise-floor.md) | `sensorNoiseMultiplier`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER` |
| [04-band-derivation.md](04-band-derivation.md) | `adviceObservation` derives from published parameters |
| [05-no-truth-leak.md](05-no-truth-leak.md) | Solving `value ± errorBand` and the shared-noise leak |
| [verification.md](verification.md) | What was probed, commands, and what was not |

Docs read per the prompt: all non-test `lat.md` docs plus root `README.md`; the
`plans/` and `deferred/` folders and `lat.md/tests/**` were not read.
