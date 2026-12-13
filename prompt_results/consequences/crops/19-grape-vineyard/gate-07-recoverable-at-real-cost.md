# Gate 7 — Recoverable at real cost

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | Dormant prune (clears injury), thin, removal, disposal |
| Handler | `pruneBlock`, `thinFruit`, `removeBlock`, `disposePerennialFruitLot` |
| Cost | Prune 28,000¢/ac; thin 26,000¢/ac; disposal 2,500¢ flat; removal returns resale |
| Bounded once-only | Prune once per dormant season; thin once per year; disposal whole-lot |
| Residual damage | Lost history/biennial state and missed windows are not restored; disposal recovers nothing |
| Free-credit check | Same-year harvest + removal charges the salvage (`sameYearRemovalChargeCents`) |
| Exact source symbol | `pruneBlock`, `removeBlock` |
| Evidence class | source-verified |
