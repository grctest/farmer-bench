# Stage 8 - Evidence and settlement

Does the probe show only real movements reaching the agent's view, or is the delta cosmetic/unwired?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Delta is wired to a live tool call | Pass | `dispatcher-transcript.ts:97` |
| Values derive from committed state | Pass | `buildObservation` reads `state` (`observe.ts:2931-2937,3254-3273`) |
| Honest count summary | Partial | notice cap asymmetry (`F-11-02`) |
| Complete change summary | No | transcript/cashFlow/opportunities absent (`F-11-01`) |
| 365-day probe | Not captured | runtime not re-probed | historical |

## Trace

- The delta is **not cosmetic**: it is produced from the real projected observation on a live dispatcher path and reuses the same ledger-derived finance fields, so a reported cash movement is a real one and a work-order change is real.
- What it does not do is summarise *every* real change. The agent in delta mode can miss a transcript entry or a new opportunity, and must do extra arithmetic for notices.
- No evidence of invented state: there is no fallback that fabricates a NAV movement, and counts are taken from the same source as the full view.
- Because no fixed-seed run was executed, the concrete numbers for a specific action are not shown here; the reconciliation argument is arithmetic on the source.
