# Stage 09 — Interaction with the crop enterprise it serves

**Stage question:** Is the subsoil-to-field loop real (persisted deep compaction, drainage, rooting), does a subsequent crop see the improvement, is a no-till field refused, and does a worn subsoiler relieve less?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| `deepCompaction` and `rootingDepthCm` persisted | `engine/crop-operations.ts:1828-1838`, `:1876-1905` | source-verified | true |
| Rooting/deep terms feed yield factor | `engine/soil-grading.ts:548-551` | source-verified | true |
| Deep compaction feeds NAV sub-bucket | `engine/scoring.ts:404-415` | source-verified | true |
| Carryover over seasons | `engine/soil-grading.ts:158-173`; `engine/observe-alerts.ts:2418` | source-verified | true |
| No-till forbids `till` | `engine/tillage-policy.ts:75-83`; `tools/registry-work-orders.ts:531-540` | source-verified | true |
| Worn implement relieves less | `engine/crop-operations.ts:1760-1788` | source-verified | **Corrected: shallow only** - `conditionFactor` affects `compactionRetention`, not `deepRelief` (`:1795-1832`, NEW-01) |
| Deep relief is condition-blind | `engine/crop-operations.ts:1812-1832` | source-verified | **NEW-01: worn and fresh relieve the same deep compaction** |

## Trace

`start_work_order(till, deep args)` -> completion -> `deepCompaction` down, `rootingDepthCm` up -> persisted -> `soilGradingQualityFactor` at crop valuation -> yield and NAV -> carryover alerts.

## Specifics and gaps

- The benefit is real and reaches yield/NAV, not just a counter.
- Because the deep branch requires deep arguments (SS-01), an ordinary till pass with the same implement yields only shallow relief.
