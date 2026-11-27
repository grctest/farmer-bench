# Stage 6 — Rate pressure (not functional)

The published replacement-rate helpers have no live buy/cull production caller; replacement decisions are not driven by an engine-computed pressure signal.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `replacementRate` `src/farmbench/engine/livestock-genetics.ts:361`; `replacementTargetForHerd` :611 |
| Reachable | Fail | source-verified | repo-wide search finds no caller outside `livestock-genetics.ts` itself (:622) |
| Executed | Fail | source-verified | no tool or tick calls either helper |
| Effective | Fail | source-verified | no buy/cull decision consumes `replacementTargetForHerd` |
| Observable | Fail | source-verified | no replacement-due alert in observation from these helpers |
| Settled | N/A | — | advisory only |
| Repeatable | N/A | — | advisory only |

## Trace

`replacementTargetForHerd` calls `replacementRate` internally (`:622`) but neither is imported by `buyLivestock`, `cullQuoteForHerd`, `buildObservation` or any tick system. A separate `livestock-cohorts.ts:1427` local variable named `replacementRate` exists for cull-class curve math but is not the genetics helper. The persona's "replacement due" signal is therefore absent from live decisions.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Helpers have no live caller | source-verified | `grep` across `src/farmbench`: only `livestock-genetics.ts:361,611,622,632` |

Finding: DC-02. No runtime probe.
