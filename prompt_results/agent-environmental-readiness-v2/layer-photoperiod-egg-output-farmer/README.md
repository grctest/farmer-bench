# Layer-photoperiod egg-output farmer - agentic readiness audit

Source audit of one narrow environmental lens: light hours around the 14-hour stimulatory
point multiplying egg output, with molt suppressing it further. Poultry lifecycle is
covered elsewhere; this audit follows the light-to-lay production curve.

**Overall verdict: PASS WITH FINDINGS.** The light programme is a real persisted tool with
8-18 h bounds, the lay multiplier reads the persisted hours and bird-weighted molt
suppression, egg units accrue through the livestock tick, and the `collect_eggs` chore mints
a graded egg lot once per day that reaches inventory and NAV. The defects are economic and
readout consistency: lighting costs nothing, the `manage_poultry status` multiplier omits
the age factor, the flock observation reports one batch instead of the flock, and shell
quality does not respond to feed or health.

## Technical vs economic result

- **Technical:** exposed, reachable and mutating. Findings: 0 High, 3 Medium, 4 Low, all
  source-verified.
- **Economic:** a 12 h programme halves lay versus 14 h, and molt drops it to 0.15, so the
  revenue difference is real; there is no paired maintained-vs-short-day lens, and runtime
  was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), standard opening restricted to a layer flock, 365-day horizon, read
from source only. No live model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | Herd status shows true multiplier; `manage_poultry status` is age-blind; flock view is single-batch |
| [02-light-programme.md](02-light-programme.md) | Light programme | Persisted 8-18 h tool, but free and not tied to natural day length |
| [03-lay-response.md](03-lay-response.md) | Lay response | `layerLayMultiplier` drives egg accrual; molt applied outside it |
| [04-night-write.md](04-night-write.md) | Night write | `advanceLayerProgramNight` does not post eggs; the collect chore does, once per day |
| [05-profit.md](05-profit.md) | Profit | Real light and molt revenue difference; no paired lens |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 3 Medium, 4 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 0
- Medium: 3 (LPE-01 free lighting; LPE-02 age-blind status multiplier; LPE-03 single-batch
  flock readout)
- Low: 4 (LPE-04 natural day length not wired; LPE-05 split egg authority / molt outside
  the multiplier; LPE-06 shell quality ignores feed and health; LPE-07 no paired
  maintained-vs-short-day lens)
