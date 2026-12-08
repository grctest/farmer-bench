# Wet-traffic compaction farmer - environmental readiness audit

Narrow lens: **wheel traffic on wet soil adds compaction that degrades infiltration, trafficability and yield until relief is earned.** The audit asks whether compaction is a dynamic physical consequence of field operations rather than a static soil-class attribute.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed** (no test, check-chain, provider or dispatcher probe authorized). Evidence is source-verified plus committed docs/tests.

## Overall verdict

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Enhancement pass: 2 confirmed / 1 corrected / 0 invalidated / 0 new. WTC-01 was widened: the static-saturation seam also drives the flat `+0.15` wet base at both writers, not just `compactionUplift`'s fallback.

**Partially functional.**

- **Technical result:** compaction is a live, persisted field quantity. A till or planting pass computes `compactionUplift` from implement weight, tyre pressure, traffic-lane confinement and wetness, then writes the bounded result into `field.compaction` / `field.deepCompaction` (`crop-operations.ts:1711-1920`, `crop-completion.ts:1169-1239`). Every downstream reader (agronomy quality fold, harvest grading, scoring, grid infiltration, observation) reads that persisted value. One Medium seam remains: the order-time uplift is fed static `soil.saturation`, not live water-filled pore space.
- **Economic result:** compaction is priced. `compactionYieldFactor` floors at 0.75 (worst case -25% yield), the agronomy quality fold applies another `1 - 0.2*compaction`, grid infiltration is cut by `1 - 0.5*compaction01`, and `environmentalQualityBreakdown` carries a signed compaction bucket into NAV. Controlled-traffic lanes halve the uplift; tillage and deep ripping relieve it. Within a 365-day horizon the effect is real but the wet-pass uplift itself is modest (<=0.25), so the economic edge is "avoid smearing", not "compaction bankrupts the farm".

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2. Wet-window decision | [stage-2-wet-window-decision.md](stage-2-wet-window-decision.md) | Fully functional |
| 3. Compaction debit | [stage-3-compaction-debit.md](stage-3-compaction-debit.md) | Partially functional |
| 4. Relief | [stage-4-relief.md](stage-4-relief.md) | Fully functional |
| 5. Consequence | [stage-5-consequence.md](stage-5-consequence.md) | Fully functional |

## Findings and evidence

- [findings-and-fixes.md](findings-and-fixes.md) - 0 Critical, 0 High, 1 Medium, 2 Low.
- [verification.md](verification.md) - what was verified, what was not, rg queries, evidence summary.

## Design references

`lat.md/crops.md#Soil`, `lat.md/crops.md#Yield and harvest`, `lat.md/crops.md#Tillage strategy and field plans`, `lat.md/weather.md#Daily weather`, `lat.md/spatial-internals.md`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md#Varieties and soil grading`.
