# Heavy-rain crusting farmer - environmental readiness audit (re-audit)

Lens: heavy rain after planting crusts the soil, cuts emergence and forces replant
decisions. Fixed seed, 365-day run, public tool surface, no live provider.

This is the second re-audit of this folder. Repository source, all non-test
`lat.md` design docs and the committed reference artifacts were read; the
previous audit's stage docs and `findings-and-fixes.md` were used as the
baseline. The prompt's "Current implementation notes (post-remediation)" block
was treated as a claim list and every claim was checked in current `src/`.

No runtime probe was run: tests, the check chain and 365-day season runs are out
of scope for this audit (operator override), and the mechanics below are
readable statically.

## Evidence labels used in this folder

- **source-verified** - read directly in `src/` during this audit.
- **committed-artifact** - read from a checked-in artifact (`docs/`, `lat.md/`).
- **runtime-probed** - produced by executing code in this session. None here.
- **historical** - reported by `lat.md/` or `CHANGELOG.md` prose, not re-run.

## Documents

| Stage | Document | Focus |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | field status, climate, rain and trafficability before planting |
| 2 | [02-planting-window.md](02-planting-window.md) | soil-temperature gate, seedbed factors, work orders |
| 3 | [03-heavy-rain-crusting.md](03-heavy-rain-crusting.md) | does rain actually cut emergence |
| 4 | [04-population-assessment.md](04-population-assessment.md) | emerged plants vs target, replant trigger |
| 5 | [05-replant-execution.md](05-replant-execution.md) | replant orders, second seed cost, new window |
| 6 | [06-stand-recovery-yield.md](06-stand-recovery-yield.md) | population into yield, penalty reconciled at harvest |
| 7 | [07-profit.md](07-profit.md) | does the fixed-seed year reward the crust response |
| - | [findings-and-fixes.md](findings-and-fixes.md) | dispositions and severity-ranked findings with exact fixes |

## Verdict

**Not ready end-to-end.** The crusting and replant chain still only runs for
whole-field stands, and the default opening field is zoned (two strips) in every
run. Zone stands are advanced by `advanceZoneTick`, which receives no crusting
input and no quality inputs at all, so the entire rain-crusting/replant loop -
loss, stand thinning, replant trigger, crust alert and crust-breaking roll - is
inert in a default 365-day run (Critical, C1). Zone stand state has no
purpose-built observation, `get_replant_advice` still ignores `zone_id`, and
`get_zone_detail` still reports the (absent) field stand's stage for every zone
(High, H1). Zoned planting on an already-occupied field still books every zone,
posts seed, then commits nothing - or throws a harness error when `replant` is
requested (High, H2).

On the whole-field path the chain does mutate state and reach yield through the
daily quality product, but two newly found correctness bugs undermine it: the
crust event detector has no since-planting baseline, so a storm that fell before
planting - or the storm that forced a replant - is charged again to the fresh
stand (High, N1); and a fit roll halves the stored 48 h total, which re-arms the
same detector on the next agronomy pass and overwrites the roll's recovery
(Medium, N2). The decision edges are still weak: the advice ignores fresh rain,
the trigger deadline is evaluated against the planting day rather than the
decision day, the replant flag is write-once, the replant quote mixes per-field
and per-acre costs, and crust loss has no yield effect for crops without a
replant target.

Counts (baseline reconstructed from this folder's earlier documents plus this
audit's new findings):

- **Resolved: 2** - the prompt-claimed "plant refused a crust-thinned stand" and
  "run-day vs January day-of-year" items (both source-verified below).
- **Partially resolved: 1** - L1 (the 48 h accumulator is persisted and
  published, but the crust path still never reads it).
- **Still open: 25** of 26 baseline items (20 of the 21 numbered findings, plus
  all five unnumbered stage-doc gaps).
- **New: 9** - 1 High, 3 Medium, 5 Low.

Open severities: 1 Critical, 3 High, 13 Medium, 17 Low.

Note on the baseline: `findings-and-fixes.md` in this folder was from an earlier
generation of the audit than the stage docs, so the numbered baseline was
reconstructed as C1, H1, H2, M1-M9 and L1-L9 (21 findings) plus five
unnumbered gaps stated only in stage prose (B1-B5). The earlier README's "11
Low" count cannot be reproduced from any file in the folder; only L1-L9 appear.

## Prompt-claim check

| Claim in "Current implementation notes" | Verdict |
|---|---|
| `REPLANT_SEED_UNITS`, `REPLANT_YIELD_FACTOR`, `carryoverPlantBackDays` exist | Verified - `emergency-response.ts:168-170`, `application-constraints.ts:425-435` (wired at `field-work.ts:321-360`). They are extractions, not semantic fixes. |
| "plant refused a crust-thinned stand" resolved | Verified for the whole-field path - `registry-work-order-planting.ts:845-885` treats `replantRecommended` as a failed stand and accepts `replant: true`. The zoned path still accepts only failed/fallow/terminated zones. |
| "run-day vs January day-of-year" resolved | Verified - `crop-zones.ts:1896` and `observability.ts:2766` both convert with `janDayOfYearFromRunDay`. |
| "the live crust curve is texture-driven" | Verified that texture is threaded (`crop-zones.ts:1871` passes `field.soil.texture`), but `CRUSTING_EMERGENCE.affectedSoils` is still `['loam','clay_loam']`, so M2 (silt loam never crusts) remains. |
| Remaining caveat: `get_replant_advice` reads only persisted `crustRain48hMm` | Verified - M1 still present (`observability.ts:2753-2772`). |

## Key sources

- `src/farmbench/engine/crop-zones.ts#cropWeatherStress`, `#advanceZoneTick`,
  `#advanceAllZones`, `#plantZone`, `#replantZone`, `#withStandTelemetry`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (crust call at
  1603-1618, quality fold at 1850-1853, telemetry at 1960-1995, zone call at
  2124-2170)
- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`,
  `#CRUSTING_EMERGENCE`, `#REPLANT_TRIGGERS`, `#replantTriggered`,
  `#crustingStandFactor`, `#FINAL_PLANTING_DAYS`
- `src/farmbench/engine/scenario.ts#startingSoil`, `#buildOpeningStripZonesForField`,
  `#attachRealismZonesToField`
- `src/farmbench/engine/crop-operations.ts#crustLossAccumulatorFor`,
  `#advanceCrustLossAccumulator`, roll handler
- `src/farmbench/engine/scheduler/zone-commit.ts#ZONE_COMMITTABLE_OPS`,
  `src/farmbench/engine/scheduler/index.ts` completion gate
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  `#createZonedPlantingWorkOrder`, `#replantAssumptionsFor`
- `src/farmbench/tools/registry/observability.ts#getReplantAdvice`,
  `#getZoneDetail`, `#getFieldStatus`, `#getNavBreakdown`
- `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`,
  `#openIncident`, `#respondToIncident`
- `src/farmbench/engine/observe-alerts.ts#canolaCrustAlertDeadlineRunDay`
- `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder`
- `lat.md/crops.md#Planting timing and weather losses`,
  `lat.md/spatial-realism.md#Field zones`, `lat.md/weather.md#Daily weather`
