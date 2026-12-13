# Gate 03 — Progressive and bounded

Nightly shrink/spoilage/quality loss compounds under clamps; no instant arbitrary reset.

## Trace tuple

- **Public tool/action and schema**: repeated Nights without remediation.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: n/a (Night).
- **Engine mutation**: loss/shrink/spoilage.
- **Scheduler/Night caller**: `agronomy`, `markets`, `livestock` passes.
- **Persisted state**: quantity, grade, moisture, quality, shelf life.
- **Observation/alert**: rising severity.
- **Recovery action**: dry/cool/clean.
- **Buyer/disposal gate**: [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]], [[src/farmbench/engine/drying.ts#wetBinSpoilageBu]], [[src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality]], [[src/farmbench/engine/postharvest.ts#advancePostharvestNight]], [[src/farmbench/engine/forage.ts#advanceForageNight]].
- **Evidence class**: source-verified.

## Assessment

- Grain spoilage/shrink is rate-based per night, multiplied by prep and storage-sensitive factors (`drying.ts:333-379,613,746`), bounded by quantity and clamped percentages.
- Produce loss uses a holding profile and bounded storage-loss share 0..1.
- Forage spoilage uses the published storage band; combustion risk rises with wetness.
- Mycotoxin risk is capped at 100 (`drying.ts:1359-1367`).
- Milk SCC and tank temperature move under bounded factors; a full dump is a threshold event.
- The wet clock clears only when the lot is actually dry (`clearWetClockIfDry`), which is a real remediation, not a reset.

No unbounded snowball or arbitrary reset was found in the writers.

**Result: PASS.**
