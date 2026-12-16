# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: herd, processor queue, market weight advice and care-due notices are visible through the real actions.

## Trace

| Element | Evidence | Class |
|---|---|---|
| `get_herd_status` | `foundationToolEntries` (`src/farmbench/tools/registry/foundation.ts`); herd detail projection `herdDetailView` (`src/farmbench/engine/observe-views.ts`) | source-verified |
| `get_processor_queue` | `src/farmbench/tools/registry/markets.ts` (registered) | source-verified |
| `manage_markets` actions | `src/farmbench/tools/registry/market-rhythm.ts` switch: `enable`, `calendar`, `bid`, `weight` (`:64,70,79,173`) | source-verified |
| Weight advice | `weightClassAdvice` and `WEIGHT_CLASSES` (`src/farmbench/engine/market-rhythm.ts`) - hog 90/120/145 kg light/target/heavy | source-verified (doc) |
| Care-due reasons | `careStatus` (`src/farmbench/engine/care.ts`) surfaced by `get_herd_status` | source-verified |
| Processing slots | `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts`) against finite daily capacity, published by the queue readout | source-verified |
| Observation | `buildObservation` alerts/deadlines/opportunities; enabling tools normalized by `noticeEnablingTool` | source-verified |

Read-only orientation: no state mutation, so settlement gates reduce to canonical omission.

No findings at this stage.
