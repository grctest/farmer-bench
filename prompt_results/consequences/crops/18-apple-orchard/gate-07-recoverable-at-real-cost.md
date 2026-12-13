# Gate 7 — Recoverable at real cost

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | Dormant prune (clears frost injury), thin (corrects load), cooler/irrigation not applicable to fruit, removal at resale, paid disposal |
| Handler | `pruneBlock`, `thinFruit`, `removeBlock`, `disposePerennialFruitLot` |
| Cost | Prune 24,000¢/ac; thin 32,000¢/ac; removal returns structure resale; disposal 2,500¢ flat; each charged once per season/year |
| Bounded once-only | Prune once per dormant season (`lastPruneSeasonStartYear`); thin once per year (`lastThinYearIndex`); disposal removes the whole lot once |
| Residual damage | Prune clears injury but not lost history/biennial state; re-thinning does not recover a missed window; disposal recovers nothing |
| Free-credit check | Removal after a same-year harvest charges the salvage it would return (`sameYearRemovalChargeCents`), so establish→harvest→remove is not a free option |
| Exact source symbol | `pruneBlock`, `removeBlock` |
| Evidence class | source-verified |

Recovery is paid, bounded and leaves residual damage.
