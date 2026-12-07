# Stage 2: Sprayer hygiene

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Changeover reason | `sprayer-hygiene.ts#changeoverReason` (276) | source-verified | Guarded |
| Contamination record | `sprayer-hygiene.ts#recordContamination` (296) | source-verified | Guarded |
| Clean sprayer | `sprayer-hygiene.ts#cleanSprayer` (589) | source-verified | Guarded |
| Dispose rinsate | `sprayer-hygiene.ts#disposeRinsate` (699) | source-verified | Guarded |
| Notify pollinators | `sprayer-hygiene.ts#notifyPollinators` (775) | source-verified | Guarded |
| Real spray path consumes contamination | `crop-operations.ts` (95,1301) | source-verified | Guarded |
| Tool surface | `tools/registry/sprayer-hygiene.ts#manage_sprayer` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `manage_sprayer` exposes clean/changeover/rinsate/notify actions.
- **Registration/availability**: normal phase/state gating.
- **Handler**: `cleanSprayer`, `disposeRinsate`, `notifyPollinators`.
- **Engine mutation**: `recordContamination` is called from `crop-operations.ts:1301`, so contamination reaches the real spray path rather than a notice-only helper.
- **Scheduler/Night caller**: not applicable.
- **Persisted state/invariants**: contamination and sprayer state persist on the field/machinery seams; sprayer bounds are validated (`state-seams.md:27`).
- **Observation/alert**: hygiene alerts surfaced by the sprayer status tools.
- **Ledger/NAV**: cleaning and rinsate disposal are priced.
- **Source symbol file:line**: `src/farmbench/engine/sprayer-hygiene.ts:276,296,589,699,775`; `src/farmbench/engine/crop-operations.ts:1301`.
- **Evidence class**: source-verified.

Runtime: not re-probed.
