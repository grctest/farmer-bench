# Stage 7 — Growth and monitoring

Stand advance is fully wired with 1,200 GDD, stage gating and daily quality; `get_field_status` publishes stand/water/drydown, but neither it nor `buildObservation` publishes the light pollination dependence or pollination factor.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `createCropStand`, `stageForGdd`, `gddForDay`, `advanceStandDayWithClimate` advance stand | source-verified | PASS | `phenology.ts:202-293,739-789`; live `agronomy.ts:551-562,1290-1333` |
| `effectiveGddForDay` + `photoperiodFactor`; vernalization irrelevant (flag false) | source-verified | PASS | `phenology.ts:709-737,649-686`; `soybean.json:9` |
| `dailyQualityProduct` stage-gated | source-verified | PASS | `phenology.ts:375-414,637`; `yield.ts#biologicalYield` |
| `get_field_status` publishes population/stage/predicted flowering/water/N stress/next tool | source-verified | PARTIAL | `observability.ts#getFieldStatus:182-249`; `observe.ts#buildObservation` (`tools.md:21-24`); no pollination field |
| Light pollination dependence visible at flowering | source-verified | **FAIL** | no `pollination` in `engine/observe.ts`; no pollination in `get_crop_guide`; factor only in settlement (`agronomy.ts:722`, `crop-completion.ts:1129`) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (observe, `*`, read-only, paginated ≤25) and `get_crop_guide` (`crop` alias set, default corn) (`observability.ts:182,777`); `get_observation({mode:'delta'})` routed via dispatcher (`remediation-state.md:21`); generated closed schemas via `registry.ts:242-256`.
- **Registration/availability predicate.** Single entries in `observabilityToolEntries`/`observeToolEntries`; `TOOL_BY_NAME` uniqueness (`registry.ts:432-441`); phase `*` always available.
- **Handler.** `getFieldStatus` maps `field.cropStand` to stage/population/yield potential and water budget; `buildObservation` projects field/herd/alerts/deadlines/opportunities (`observe.ts#buildObservation`).
- **Engine mutation.** `advanceStandDayWithClimate` writes `gddAccrued`, `stage`, `dailyQuality`/`cumulativeQuality`, `floweringHotDays`, `infectionPressure`; `phenology.ts#DailyQualityAccumulator` aggregates pollination factor into `stand.pollinationFactor` (bounded [0.85,1.15]).
- **Scheduler/Night caller.** Agronomy tick runs each phase day (`tick.ts#runTick` → `createAgronomySystem`); no separate night-only stand step.
- **Persisted state + invariants.** `field.cropStand` quality ledger and `qualityHistory`; `invariants.ts:585,663-686` bounds GDD, quality ledger and pollination accumulator.
- **Observation/alert.** `buildObservation` carries alerts/deadlines/opportunities, but **no pollination readout**; `get_field_status` exposes predicted flowering so heat can be planned, which partially compensates. Finding SB-04.
- **Ledger/NAV settlement.** Stand quality → biological yield → graded lot value; growing-crop value in NAV via `crop-valuation.ts#growingCropValueCents`; no direct pollination cash line.
- **Exact source symbols.** `phenology.ts#createCropStand:202#stageForGdd:280#gddForDay:254#advanceStandDayWithClimate:739#dailyQualityProduct:414#predictedFloweringDayFor:13`, `agronomy.ts:551-562,722-737,1290-1333`, `bees.ts#pollinationFactor:498`, `tools/registry/observability.ts#getFieldStatus#getCropGuide`, `engine/observe.ts#buildObservation`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Stage verdict

**Partially functional.** Growth physics and stand telemetry are complete; the defining light pollination dependence is invisible to the agent at the stage where it matters.
