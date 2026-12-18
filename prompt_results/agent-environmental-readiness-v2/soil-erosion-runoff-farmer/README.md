# Soil-erosion runoff farmer - environmental readiness audit (re-audit)

Lens: rain and ground cover drive soil erosion and P/K runoff as a real
externality, answered by neighbour water-quality complaints. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No runtime probe, test run or full-season
run was executed for this re-audit; every claim below is static (docs and
source) or committed-artifact evidence.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-tillage-and-residue.md](02-tillage-and-residue.md) |
| 3 | [03-rain-erosion-runoff.md](03-rain-erosion-runoff.md) |
| 4 | [04-neighbour-complaint.md](04-neighbour-complaint.md) |
| 5 | [05-fertility-yield-debit.md](05-fertility-yield-debit.md) |
| 6 | [06-profit.md](06-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The erosion chain is live and better instrumented than at the previous audit:
one slope/cover-aware `runoffForField`, a Night topsoil/N/P/K/OM debit, per-tick
P/K runoff settlement, waterway sediment folded into the annual rate, a causal
`runoff` complaint with a working response tool, and new `get_erosion_status` /
`get_drainage_risk` reads plus an erosion alert. Three structural problems
remain:

1. **Bare unmanaged ground is exempt from every erosion consequence** - no
   debit, no runoff, no yield-memory penalty, no complaint (High).
2. **The 25 kg/ha runoff-complaint threshold is below the reachable minimum of
   any managed field** (best case 34.2 kg/ha/yr), so the complaint fires weekly
   regardless of conservation (High).
3. **The published lens for this prompt is a starting-pool fertility proxy**
   identical to six other soil-pool lenses (and the same committed hash pair
   as ten other lens rows), not marked as a proxy, so the committed evidence
   would pass without any erosion code (Medium).

Counts: 15 open findings - 2 High, 7 Medium, 6 Low; no Critical. Of the six
previous findings, 0 are fully resolved, 1 is partially resolved and 5 are
still present; the remediation's `applyErosionSoilDebit`, conveyance-sediment
and slope-read items are verified resolved.

## Key sources

`src/farmbench/engine/soil.ts#runoffForField`, `#slopePctForField`,
`#coverFractionForField`, `#erosionLossKgHaPerYear`,
`#phosphorusPotassiumRunoffKgHa`, `#applyErosionSoilDebit`;
`src/farmbench/engine/agronomy.ts#createAgronomySystem` (lines 1508-1540);
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa`,
`#waterwaySedimentLossForField`, `#waterwayConveyanceShare`;
`src/farmbench/engine/community.ts#causalComplaintSignals`,
`#COMMUNITY_COMPLAINT_KINDS`, `#recordNeighbourComplaint`;
`src/farmbench/engine/yield.ts#soilMemoryYieldFactor`;
`src/farmbench/tools/registry/observability.ts#getErosionStatus`,
`#getDrainageRisk`; `src/farmbench/engine/observe-views.ts` (lines 3569-3605);
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (lines 22-28,
790-796); `lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage`,
`lat.md/community-welfare.md#Community standing`,
`lat.md/environmental-systems.md#Environmental readiness integration`.

## Method

Static re-audit of the current working tree (uncommitted remediation
included). I first read the prompt, the previous report's README,
findings-and-fixes and stage docs, then the in-scope `lat.md` docs and root
README, then verified every "Current implementation notes" claim and every
previous finding against `src/` with grep/glob and file reads. No tests, check
chain or season simulations were run (operator compute limit).
