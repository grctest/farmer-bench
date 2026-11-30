# Findings and fixes — wet-traffic-compaction-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (2)

### Medium — Operation-time uplift uses static saturation, not live WFPS [source-verified]
compactionUplift is driven by a static soil saturation classification at operation time (crop-completion.ts:1054) rather than the live water-filled pore space that work-windows/soil.ts compute, so a field that dried to field capacity between planning and the pass can still be charged wet-traffic compaction.

**Fix:** Feed current soil.waterMm/fieldCapacityMm (WFPS) from soil.ts into compactionUplift at the moment the operation completes, keyed to workWindowOperationForOrder (:229).

**Positive regression:** A pass on a genuinely wet field adds more persistent compaction than the same pass on a dried field.

**Negative regression:** A dry pass adds no uplift; a forged machine weight label is ignored in favour of the stamped implement weight.

### Low — No paired wet-traffic counterfactual lens [source-verified]
No wet-traffic-compaction-farmer lens exists in the runner environmental drivers or published baseline reference artifact, so the long-run yield/NAV cost of careless wet traffic versus timed operations is unproven.

**Fix:** Add a paired cropLens comparing wet-window traffic plus deep ripping against dry-window operations at the same seed, asserting yield and NAV delta.

**Positive regression:** The dry-window arm retains higher yield/NAV than the wet-traffic arm across the season.

**Negative regression:** The lens fails loudly on an unknown id; relief cannot over-recover past the uncompacted baseline.

## Resolved since the prior audit

- **Dead compaction helper and divergent yield-factor reader — RESOLVED.** crop-completion.ts:1054 calls soil-grading.ts#compactionUplift and soil-grading.ts#compactionYieldFactor (:125, :458) reads the same persisted compaction value; the suspected dead seam is closed. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- soil-grading.ts#compactionUplift, #compactionYieldFactor (:125, used at :458) **[source-verified]**
- crop-completion.ts:1054 (uplift applied), crop-operations.ts (tillage/planting writes) **[source-verified]**
- work-windows.ts#workWindowOperationForOrder (:229) **[source-verified]**
- soil.ts#coverFractionForField, #slopePctForField **[source-verified]**

