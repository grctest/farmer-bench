# Stage 3 - Weight-class advice

Question: does `weightClassAdvice` return a genuine sell/wait signal per weight class rather than a constant?

## Verdict

Fully functional as a pure advisory: the mapping is a real three-class threshold function, not a constant. It has no economic channel into processing price or eligibility (F03-2).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `market-rhythm.ts#weightClassAdvice` (294-309) | source-verified | Pass |
| Cattle classes | `WEIGHT_CLASSES.cattle` 450/620/800 kg (39-42) | source-verified | Pass |
| Hog classes | `WEIGHT_CLASSES.hog` 90/120/145 kg | source-verified | Pass |
| Per-class signal | light -> `wait`; target below target -> `finish`; at/above target -> `sell`; heavy -> `sell` (299-308) | source-verified | Pass - not constant |
| State-derived herd weight | `manage_markets` weight action reads `herd.avgWeightKg` when `herdId` is supplied (`tools/registry/market-rhythm.ts:230-233`) | source-verified | Pass |
| Species consistency | Rejects a species that contradicts the herd (214-229) | source-verified | Pass |
| Unknown species | `VALIDATION_ERROR` (206-213) | source-verified | Pass |
| Economic channel | No price, eligibility or slot effect in `send_to_processing` reads the class | source-verified | **Gap - F03-2** |
| Caller weight | With a herd, caller `weightKg` is ignored in favour of persisted weight | source-verified | Pass |

## Trace

The function compares a weight against published light/target/heavy thresholds per species and returns `{cls, advice, targetKg}`. The tool can derive the weight from persisted herd state or accept a caller weight for a hypothetical species, and when the advice is `sell` it adds `enablingTool: 'send_to_processing'`. That hint is the only link to an action: the processing settlement does not read the class, so following the advice versus ignoring it changes nothing except the agent's own next call.

## Findings

- **F03-2 (Medium)** - weight-class advice has no economic channel.
