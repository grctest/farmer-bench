# Stage 2 — Site and soil: best and worst ground (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_field_status` publishes soil class, pH, trafficability and reason, compaction, stone load, rotation pathogen pressure, yield potential and next-tool hints before the agent commits. | `tools/registry/observability.ts#getFieldStatus` ~588–700; `soil.ts#soilTrafficabilityReason`, `isTrafficable` | source-verified |
| Reachable | Field selection reads persisted soil texture, pH and compaction from field state; no hidden state gates the read. | `engine/state/field-state.ts#FieldState`; `observability.ts#getFieldStatus` | source-verified |
| Executed | Soil multipliers and pH quality are consumed in yield potential: `soilClassMultiplier`, `soilGradingQualityFactor`, `phQualityFactor`, `isTrafficable` gate fieldwork. | `soil.ts#phQualityFactor`, `#waterStress`, `#nutrientSufficiency`; `soil-grading.ts#soilGradingQualityFactor`; `agronomy.ts` soil pass | source-verified |
| Effective | Worst ground is real: waterlogging/crusting/drought stress; compaction, stone dockage, stale-lime ceiling and out-of-sufficiency pH all reduce realized quality/yield. Tile drainage and controlled drainage alter waterlogging and trafficability. | `soil.ts#updateSoilWithFlux/#nutrientMassBalance/#soilTrafficabilityReason`; `soil-grading.ts#limeStalenessYieldFactor`, `#LIME_STALE_DAYS_WITHIN_HORIZON`; `tile-drainage.ts#drainedWaterloggingFactor`, `#drainageTrafficabilityGain` | source-verified |
| Effective | A preceding small grain raises `rotationPathogenPressure`; favourable rotation returns a quality bonus. Oats shares the small-grain host group with sorghum/barley. | `crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#refinedRotationQualityFactor`; `observability.ts` ~689 | source-verified |
| Effective | Stubble flag changes harvest residue handling; mulch/no-till residue credit reaches state: `MULCH_BONUS_CROPS` includes oats and is consumed at harvest; a `till` order on a no-till field is refused. | `crop-completion-harvest.ts` 1619–1625; `crop-completion.ts` 999/#applyPlantCompletion; `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |
| Effective | Cool-season advantage is not display-only: the 4.4 °C GDD base and 4 °C soil gate make early, cool ground viable, while frozen ground (<2 °C) blocks traffic. | `crops/oats.json#gdd.base_c`; `timing-curves.ts#PLANTING_SLOPES.oats.minSoilTempC=4`; `weather.ts#work-window` trafficability note | source-verified |
| Observable / recoverable | `soilTrafficabilityReason` and `stale lime` status are published with enabling tools (`install_tile`, soil retest); `scout_field` / spray-resistance gates surface before action. | `observability.ts` ~639–648; `observe-alerts.ts#fieldDecisionProjection`; `field-work-resistance.ts#sprayResistanceDecision` | source-verified |
| Settled | Soil yield multiplier and residue/mulch bonus post into the harvest lot value once per completion (idempotent order id). | `crop-completion-harvest.ts#applyHarvestCompletion`; `ledger.ts#postLedgerEntry` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| soil class / pH / trafficability / compaction / stone read before commit | source-verified | `observability.ts#getFieldStatus` |
| small-grain pathogen pressure & rotation bonus | source-verified | `crop-quality.ts#rotationPathogenPressure` |
| mulch credit includes oats and reaches harvest | source-verified | `timing-curves.ts#MULCH_BONUS_CROPS`, `crop-completion.ts` 999 |
| stubble changes residue | source-verified | `crop-completion-harvest.ts` 1619 |
| 4.4 °C base reflected in simulation, not just display | source-verified | `oats.json`, `crop-completion.ts#baseTempC`, `agronomy.ts#gddForDay` |

## Notes

No oat-specific soil defect found. `ZONE_GDD_BASE_C.oats = 5` is a fallback only;
live zoned planting passes the catalog 4.4 °C from `crop-zone-commit.ts` ~812/887/939.
