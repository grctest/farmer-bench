# Stage 5 - Fertility and yield debit

## What works (source-verified)

- `src/farmbench/engine/soil.ts#applyErosionSoilDebit` (lines 1487-1547)
  removes organic matter (1.5x the loss fraction, capped at the pool), mineral
  N, P and K (surface enrichment 2, capped at each pool) and returns
  `soilLostKgHa` plus the structured losses. It is called from the agronomy
  Night pass on the settled soil (`src/farmbench/engine/agronomy.ts`, lines
  1532-1540), so the debit reaches the persisted `SoilState` that growth reads.
- A second, larger yield channel exists: `erosionLossKgHa` feeds
  `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` (lines 377-386,
  erosion term `1 - min(0.15, erosionLossKgHa/20_000)`) through the
  `physicalQuality` product in agronomy.ts lines 1834-1842. A conventional
  field at ~2,000 kg/ha/yr loses up to 10% yield, a no-till field at ~500 loses
  ~2.5%.
- Downstream, lower N/P/K lowers `nutrientSufficiency` and organic matter
  lowers water holding and mineralisation, so yield is affected through the
  normal sufficiency path (`lat.md/crops.md#Soil`).
- The stand accumulates the nightly loss as `cropStand.soilLostKgHa`
  (agronomy.ts lines 1989-1994; `src/farmbench/engine/phenology.ts`, line 302),
  and the field persists `erosionLossKgHa`, which feeds later managed-field
  detection and the complaint signal.
- The read surface shows `soilLostKgHa`, `standSoilLostKgHa` and
  `fieldErosionLossKgHa` in the observation (observe-views.ts lines 3569-3584)
  and in `get_field_status`/`get_erosion_status` (observability.ts lines
  675-676, 2540-2550).

## Gaps for an agent

- **The debit is silent and its yield channel is unprojected.** The debit
  mutates soil with no notice or ledger line, and the harvest `explain` block
  has no erosion/soil-memory limiter (observe-views.ts `yieldLimiters`,
  lines 3278-3326) even though `soilMemoryYieldFactor` is a settlement input -
  the agent cannot attribute yield loss to erosion (Medium - M3).
- The call-site loss fraction is an undocumented override:
  `min(0.002, nightly/100_000)` is 5x below the helper's own default for the
  same nightly input (`nightly/20_000`, soil.ts line 1509), and the 0.002 cap
  never binds (max reachable nightly is roughly 15 kg/ha). The structured
  `ErosionSoilDebit.losses` are discarded at the call site (Low - L3).
- `get_erosion_status.soilLostKgHa` adds the season-cumulative stand loss to
  the annual field rate (observability.ts line 2548), so the reported total
  roughly doubles by year end; `coverPct` is actually a 0..1 fraction
  (line 2552) (Low - L4).

## Verdict

**Functional**: topsoil and nutrient loss mutate real pools and yield is
affected through both nutrient sufficiency and the soil-memory factor. It is
under-observed, not cosmetic.
