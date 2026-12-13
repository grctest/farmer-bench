# Gate 4 — Propagating

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Planting after a flower season; hive placement; cooler use; florist settlement |
| Handler | `rotationPathogenPressure` (`src/farmbench/engine/crop-quality.ts`), `canonicalPollinationFactor` (`src/farmbench/engine/bees.ts`), `flowerCoolerCapacityGate` (`src/farmbench/engine/infrastructure-assets.ts`) |
| Engine mutation | Rotation factor multiplies successor `managementQuality` in agronomy; pollination factor multiplies stand quality; cooler capacity refuses an over-capacity hold |
| Spread paths | (a) Rotation: `cut_flowers` participates through `ROTATION_PATHOGEN_HOST_GROUPS` and `rotationPathogenPressure` (sclerotinia group shared with sunflower/sunflower_flowers/dry_bean for sclerotinia). (b) Bees/hive: `CROP_POLLINATION.cut_flowers = [0.5 hives/ac, light 0.25 sensitivity]`, consumed by `canonicalPollinationFactor` at flowering. (c) Cooler: one 2,400-bunch structure shared by all flower lots. (d) Cutting crew: `postFlowerCutLabour` shares workers and daily shift cap. (e) Demand headroom: per crop/year cap. |
| Persistence | Rotation history is a bounded four-season store; cooler stamps persist on lots; demand settlements persist per year |
| Exact source symbol | `rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS`, `canonicalPollinationFactor`, `flowerCoolerCapacityGate` |
| Evidence class | source-verified |

Gap: disease pressure reaches the successor through history, but there is no separate contamination/cleanup cost for a mouldy hold beyond grade decay and disposal; the cleanup seam is the paid cooler operating cost, not a sanitisation action.
