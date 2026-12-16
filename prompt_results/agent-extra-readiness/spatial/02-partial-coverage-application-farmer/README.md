# Partial-coverage application farmer — agent-readiness audit

Lens: half-field applications burn locally, spread pests and respect buffers. Persona: an AI
agent treating half a field at double the per-acre rate and checking deposits, burn, drift and
setbacks on a fixed-seed run (no live model provider).

**Verdict: READY-WITH-GAPS.** Deposits and burn stay local to the worked zones, the worked
fraction caps the rate, and pest spillover runs from live zone commits. But `bufferMaskBlocked`
is test-only, manure setbacks are recorded rather than refused, and the cell mask is not carried
into the deposit helpers (only zone ids plus a worked fraction).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone geometry visible; mask/setback geometry not. |
| 2 | Coverage truth | [02-coverage-truth.md](02-coverage-truth.md) | Mask marks worked cells; application uses zones + fraction. |
| 3 | Local nutrient deposit | [03-local-nutrient-deposit.md](03-local-nutrient-deposit.md) | Only target zones gain N/P/K. |
| 4 | Manure and buffers | [04-manure-and-buffers.md](04-manure-and-buffers.md) | Setback breach reported, not refused. |
| 5 | Spray damage and pests | [05-spray-damage-and-pests.md](05-spray-damage-and-pests.md) | Over-spray local; pests spread additively. |
| 6 | Weather coupling | [06-weather-coupling.md](06-weather-coupling.md) | Wind/hail enter via per-cell deltas. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | Zone commit and crop ops call the kernels. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Committed tests cover the pure helpers. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
