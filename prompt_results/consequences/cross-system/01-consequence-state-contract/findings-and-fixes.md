# Findings and fixes - consequence state contract

## Resolved since prior audit
No prior cross-system audit exists in `prompt_results/consequences/cross-system/`. Adjacent prior audits exist for `animals/`, `crops/` and `equipment/` only; they are historical and were not used to establish current status. Nothing to mark resolved or still-open from a prior cross-system audit.

## F-01-04 - High - caller attestation clears a persisted honey residue hold
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (public tool `clear_honey_residue`, schema `verified?: boolean`) -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation(state, colonyId, verified)`.
- **Caller chain**: `TOOL_REGISTRY` entry order 63.73 -> handler reads `input['verified'] === true` -> `clearApiaryResidueViolation` clears `colony.chemicalResidueViolation` when `verified || honeyKg <= 0`.
- **Persisted before/after**: `apiary[i].colony.chemicalResidueViolation` `true` -> `false`; no residue-test record is written, no lab fee is posted.
- **Ledger/NAV effect**: none. The flag feeds `#apiarySaleBlocked` and honey grade; clearing it for free can restore sale access.
- **Why the gate fails**: the recovery gate is a caller label, not persisted state. The docstring says "verified re-sample", but nothing verifies a sample exists. `lotConsumptionBlock`'s residue branch is not consulted for honey clearance.
- **Exact fix**: replace the boolean with a `sampleId` resolved against a persisted `residueTestResult` written by the residue-lab tool for a `honey_extracted` lot from that colony; clear only when `tested === true && passed === true` and the sample is newer than the violation stamp. Keep the disposal branch (`honeyKg <= 0`) as-is. Echo and ignore any caller `verified` key through `callerAttestationIgnoredArgs`.
- **Negative regression**: force a residue violation, call `clear_honey_residue {colonyId, verified:true}` -> must be refused with an enabling tool naming the lab test; `apiarySaleBlocked` stays true.
- **Positive regression**: run the paid residue screen on the colony's honey lot, then clear by `sampleId` -> flag clears once, fee posts once, withdrawal clock (if any) still blocks.

## F-01-01 - Medium - deep-compaction carryover is disclosed but never settled
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_ANNUAL_PERSISTENCE`, `#DEEP_COMPACTION_CARRYOVER_ID`; only caller `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`.
- **Persisted before/after**: `field.deepCompaction` unchanged across the year; the alert computes `carried = current * 0.9^yearsElapsed`.
- **Ledger/NAV effect**: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices `field.deepCompaction` at up to 8% of soil quality, so NAV keeps the undecayed value while the agent is told it decayed.
- **Exact fix**: either (a) add a Night/year-boundary writer that applies `deepCompactionCarryover` to `field.deepCompaction` once per crop year with a persisted year stamp, or (b) remove `settlementInput: true` and the 0.9 claim from the alert and label it as an advisory projection under `COMPACTION_PROJECTION_ID`. Option (a) matches the published carryover contract.
- **Negative regression**: deep-till compaction to 0.4, cross day 365 -> NAV soil sub-bucket must reflect 0.36-derived compaction, not 0.4; no second decay in the same year.
- **Positive regression**: deep rip the field -> persisted compaction falls through the depth-factor path and NAV lifts once.

## F-01-02 - Medium - material-vector episode stays bound to a retired herd
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`; `#activeMaterialVectorEpisode`; consumer `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (lines around the material episode check).
- **Persisted before/after**: `HealthEpisodeState.herdId` remains the retired herd id after replacement; the replacement herd's `materialVectorEpisodeIds` are copied but those markers only block for `#MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14).
- **Exact fix**: in the replacement path, re-key every open episode (`endedDay === undefined`) from `source.id` to `replacement.id` while preserving `startedYearIndex`/`startedDay` and `materialLotId`; alternatively make `activeMaterialVectorEpisode` also match a herd whose `materialVectorEpisodeIds` contains the episode's `MATVEC-<lot>-<year>-<day>` key. The first fix matches the stated contract ("cause survives herd replacement").
- **Negative regression**: create a confirmed material episode, replace the herd, advance 15 days -> sale gate must still return `QUARANTINE_BLOCK` naming the episode.
- **Positive regression**: veterinary clearance ends the episode -> replacement herd sells once the pending marker ages out.

## F-01-03 - Medium - capped waste-spill liability remainder never accrues
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (uncontained-spill loop), `#wasteLiabilityStamp`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`.
- **Persisted before/after**: stamp `waste_liability_posted:<spillId>:<year>` added to `programsState.applications`; `fines` debited by `min(cap, liability)` once per crop year; `alreadyPostedCents` is hard-coded `0`.
- **Ledger/NAV effect**: a spill with liability > 50,000 cents carries at most 50,000/year and never the remainder, contrary to the "accrues across ticks" comment.
- **Exact fix**: persist posted cents per spill (for example a `funds['waste_liability_posted:<spillId>']` counter), pass it as `alreadyPostedCents`, and stamp per tick (`...:<year>:<day>:<phase>`) so successive Nights accrue the remainder under the cap until liability is fully posted.
- **Negative regression**: create a 200-unit spill (100,000c liability), run two Nights -> cumulative posted must reach 100,000 over two ticks, not stop at 50,000.
- **Positive regression**: contain the spill -> no further accrual, existing postings retained.
