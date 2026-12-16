# Findings and fixes - weed program

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F41-02 - Low - Advisory seedbank projection uses fixed assumptions that disagree with live math

- **Evidence (SV):** `src/farmbench/engine/soil.ts#projectWeedSeedbank` (lines 1284-1330) calls `advanceWeedSeedbank` with caller-supplied or default `escapesPerSeason` (1) and `controlsPerSeason` (0), while the live tick (`src/farmbench/engine/agronomy.ts:1481`) derives escapes from stand presence and recent weed control and passes `controlled:false`, and actual control is settled separately on spray/mechanical completion (`crop-operations.ts:1171-1190,1780-1797`). The projection therefore ignores the largest term of the real system.
- **Impact:** the multi-season forecast can show a seedbank rising while a well-controlled field is falling. It is advisory-only and writes no state.
- **Fix:** feed the projection from persisted field history (completed weed passes, escapes) or label it explicitly as a hypothetical baseline and exclude it from decision alerts.
- **Positive regression:** a field with four completed control passes projects a lower seedbank than the same field with none.
- **Negative regression:** the projection never mutates `field.weedSeedbank`.

## F41-03 - Medium - Resistance gate is booking-time only

- **Evidence (SV):** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`/mode checks run at spray-order creation; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` revalidates capacity and machine capability, not resistance. See also prompt 40 `IPM-01`.
- **Impact:** a queued same-mode order can activate after resistance has risen past the gate, so the rotation discipline is bypassable.
- **Fix:** re-evaluate resistance (and the weed-stage threshold) at activation and on resume.
- **Positive regression:** a queued second same-mode pass is refused at activation with the resistance code.
- **Negative regression:** a rotated mode activates.

## F41-04 - Low - `advanceWeedSeedbank` mixes per-day and per-call terms

- **Evidence (SV):** growth and cover are multiplied by `days` but `control` is a flat 0.18 per call (`src/farmbench/engine/soil.ts:1267-1276`). A caller that batches several days into one call gets one control credit; four daily calls get four.
- **Impact:** only the projection calls it with multi-event loops today; a future batching caller would under-control.
- **Fix:** multiply control by `days` (or document it as per-event and name the parameter `controlEvents`).
- **Positive regression:** one call with `days: 4, controlled: true` equals four daily controlled calls.
- **Negative regression:** `days: 0` changes nothing.
