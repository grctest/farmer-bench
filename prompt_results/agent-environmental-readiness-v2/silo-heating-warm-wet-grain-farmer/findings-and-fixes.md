# Findings and fixes — silo-heating-warm-wet-grain-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### High — Observation readout uses grain gate for oilseed [source-verified]
The observation silo-heating flag is computed with the grain thresholds rather than storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS (:608), while the loss predicate now uses the oilseed gate; an oilseed lot can be reported safe but still lose bushels at Night (or vice versa).

**Fix:** Have the observation path call siloHeatingRiskLots (which already selects the oilseed gate) instead of the grain-only predicate, so notice and loss cannot disagree.

**Positive regression:** A warm wet oilseed lot is flagged in status and charged the same night.

**Negative regression:** A cool dry oilseed lot is neither flagged nor charged; a forged lot-type label is ignored.

### High — Night predicate hardcodes 25 C [source-verified]
The silo_heating event gate is documented as firing only when siloHeatingRiskLots(inventory, 25) is non-empty (storage-logistics.ts:699), so the Night roll uses a fixed 25 C rather than the lot's persisted temperature or the seeded ambient warmth.

**Fix:** Replace the literal 25 with the persisted lot temperature/derived ambient gate used by siloHeatingRisk (:905) so the event roll matches the loss predicate.

**Positive regression:** A lot above its threshold temperature rolls the event and takes the loss at seed 1.

**Negative regression:** A lot below threshold never rolls; the gate and the loss predicate use one shared value.

### Low — No paired aerated counterfactual lens [source-verified]
No silo-heating-warm-wet-grain-farmer lens exists in the runner drivers/baseline artifact, so the bushel advantage of aeration/drying over a warm wet bin is unproven at season level.

**Fix:** Add a paired cropLens comparing aerated/dried bins against warm wet bins at the same seed, asserting bushel and NAV delta.

**Positive regression:** The aerated arm loses no bushels and nets more than the warm wet arm.

**Negative regression:** The warm wet arm takes the Night loss once; lens id drift fails loudly.

## Resolved since the prior audit

- **Notice-only loss, oilseed threshold in loss predicate, alert publication — RESOLVED.** storage-logistics.ts#siloHeatingRiskLots (:645) selects SILO_HEATING_OILSEED_THRESHOLDS (:608) and market-system.ts:456 applies siloHeatingLossBu; the silo_heating alert is published in observe-alerts.ts. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- storage-logistics.ts#siloHeatingRiskLots (:645), #SILO_HEATING_OILSEED_THRESHOLDS (:608), #siloHeatingLossBu **[source-verified]**
- drying.ts#siloHeatingRisk alias (:905); market-system.ts:456 (loss applied), drying.ts#MAX_DRYING_AIR_TEMP_C (:1036) **[source-verified]**
- finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT (:66); lender.ts#hasWarehouseReceipt (:151) **[source-verified]**
- observe-alerts.ts (silo_heating alert, event gate comment storage-logistics.ts:699) **[source-verified]**

