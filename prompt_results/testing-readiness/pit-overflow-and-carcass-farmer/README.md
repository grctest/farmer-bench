# Pit-overflow and carcass farmer — testing-readiness audit

Lens: waste accumulation and pathogen load. The agent registers a minimal pit for a large
herd, never hauls, and leaves dead stock past its disposal deadline for several nights.
Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** Storage fills from a real herd pool, overflow fines post once
per facility until freeboard returns, mass conservation is invariant-checked, and carcass
disposal compounds with a pathogen risk. The gaps are opt-in compounding and the predation
seam's default.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Pit fill and overflow | [01-pit-fill-and-overflow.md](01-pit-fill-and-overflow.md) | Once-per-trigger fine, cleared by freeboard. |
| 2 | Mass conservation | [02-mass-conservation.md](02-mass-conservation.md) | Facility levels reconcile to the pool within 1 kg. |
| 3 | Carcass compounding and predation | [03-carcass-compounding-and-predation.md](03-carcass-compounding-and-predation.md) | Exponential cap; predation multiplier needs the seam. |
| 4 | Observation warning | [04-observation-warning.md](04-observation-warning.md) | Alerts fire before the overflow. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
