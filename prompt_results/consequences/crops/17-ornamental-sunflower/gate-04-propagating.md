# Gate 4 — Propagating

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Plant a successor after the season; hive placement; cooler use; florist settlement |
| Handler | `rotationPathogenPressure` (`src/farmbench/engine/crop-quality.ts`), `ROTATION_PATHOGEN_HOST_GROUPS`, `canonicalPollinationFactor` (`src/farmbench/engine/bees.ts`), `flowerCoolerCapacityGate` |
| Engine mutation | Rotation pressure multiplies successor management quality; pollination multiplies stand quality; cooler capacity refuses over-capacity |
| Spread paths | Sclerotinia host group: `sunflower_flowers`, `sunflower`, `dry_bean`, `cut_flowers` all map to `'sclerotinia'`, consumed by `rotationPathogenPressure`; bees: `CROP_POLLINATION.sunflower_flowers = [0.5, fs25_boosted 0.5]`; shared 2,400-bunch cooler; shared cutting crew and shift cap; per-crop demand headroom |
| Persistence | Four-season rotation history; lot grade/vase life; settlement rows |
| Exact source symbol | `ROTATION_PATHOGEN_HOST_GROUPS`, `rotationPathogenPressure`, `canonicalPollinationFactor` |
| Evidence class | source-verified |

The sclerotinia membership is exact: a sunflower → sunflower_flowers succession is priced as a host-on-host rotation. Interval asymmetry is recorded in `findings-and-fixes.md` (OS-05).
