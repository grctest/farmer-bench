# Cell-kernel-close farmer — agent-readiness audit

Lens: the live `closeDayCell` kernel closes `q_day` with product-of-quality sensitivities and a
zero-GDD thermal fallback, not the diagnostic helper. Persona: an AI agent driving seeded days and
reading grid/field status between `end_phase` calls at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** The live close writes `qDay` from `closeDayCell` with
`DEFAULT_SENSITIVITIES`, keeps a zero-GDD thermal fallback, zeroes accumulators and clears dirty
bits, and its zone means reach field quality and NAV. The equal-weight `qDayForCell` is
diagnostic-only, and because Night closes instead of updating, the annual demand spread over
1460 ticks is only applied on 3 of 4 ticks.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grid status shows `lastNightClosed`, zone means, checksum. |
| 2 | Tick accumulation | [02-tick-accumulation.md](02-tick-accumulation.md) | Six channels + thermal fallback arrays per cell. |
| 3 | Night close | [03-night-close.md](03-night-close.md) | `closeNightChunks` writes qDay for dirty cells. |
| 4 | Sensitivity product | [04-sensitivity-product.md](04-sensitivity-product.md) | Geometric product, not arithmetic blend. |
| 5 | Zero-GDD fallback | [05-zero-gdd-fallback.md](05-zero-gdd-fallback.md) | Unweighted thermal mean when no GDD. |
| 6 | Clean-up | [06-clean-up.md](06-clean-up.md) | Accumulators/weights zeroed, dirty cleared. |
| 7 | Live versus diagnostic | [07-live-versus-diagnostic.md](07-live-versus-diagnostic.md) | Settlement reads the raster; helper unused. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Reaches NAV; cadence mismatch (gap). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
