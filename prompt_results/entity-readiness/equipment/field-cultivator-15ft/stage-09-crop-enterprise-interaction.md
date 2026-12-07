# Stage 09 — Interaction with the crop enterprise it serves

**Stage question:** Is the cultivate-to-field loop real, does a timed weed flush change weed pressure, does a later planting see the prepared seedbed, is no-till refused, and does a worn cultivator prepare ground more slowly?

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
| Weed seedbank multiplied by `tillWeedMultiplier` | `engine/crop-operations.ts:1528-1531`, `:1876-1905` | source-verified | true |
| Seedbed stamp persisted | `engine/crop-operations.ts:1790-1798` | source-verified | true |
| Same-year seedbed gives establishment bonus | `engine/crop-interventions.ts:110-121` | source-verified | true |
| Stale (prior-year) seedbed gives no bonus | `engine/crop-interventions.ts:112-114` | source-verified | true |
| No-till forbids `till` | `engine/tillage-policy.ts:75-83`; `tools/registry-work-orders.ts:531-540` | source-verified | true |
| Invariant re-asserts policy | `engine/state/invariants-extra.ts:1874` | source-verified | true |
| Condition factor reduces relief / weed kill | `engine/crop-operations.ts:1760-1788` | source-verified | true |

## Trace

`start_work_order(till, depth, passes)` -> completion -> seedbed + weed seedbank + residue + compaction persisted -> planting (`crop-interventions`) reads `seedbedPrepared`/`seedbedQuality`/`seedbedYearIndex` and applies a bounded bonus -> later weed pressure reads the reduced seedbank.

## Specifics and gaps

- A "seedbed ready" label cannot be faked: the bonus requires `seedbedPrepared === true` and the same `seedbedYearIndex`.
- The weed flush is a seedbank multiplier, not an immediate visible-weed kill; it is consequential at the next flush/germination.
