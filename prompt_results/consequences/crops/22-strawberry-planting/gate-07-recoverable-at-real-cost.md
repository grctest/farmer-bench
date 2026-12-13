# Gate 7 — Recoverable at real cost

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | Dormant prune (clears injury), thin, removal, disposal |
| Handler | `pruneBlock`, `thinFruit`, `removeBlock`, `disposePerennialFruitLot` |
| Cost | Prune 12,000¢/ac; thin 18,000¢/ac; disposal 2,500¢ flat; removal returns resale |
| Bounded once-only | Prune once per dormant season; thin once per year; disposal whole-lot |
| Residual damage | Lost history/biennial state and missed windows are not restored |
| Free-credit check | Same-year harvest + removal charges salvage |
| Haircut recovery | No caller can remove the provisional haircut: `sellPerennialFruitLot` reads `lot.valueCents` and only reports the unhaircut value |
| Exact source symbol | `pruneBlock`, `removeBlock`, `sellPerennialFruitLot` |
| Evidence class | source-verified |
