# Stage 10 — Interaction with the crop and enterprise served

**Question:** Does cultivation reduce persisted weed pressure/seedbank, does the resistance state move, is before/after observable, and is a clean/out-of-window field refused?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — mechanical resistance only | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Completion reduces seedbank by `decision.efficacy × timing × efficacyShare` | `src/farmbench/engine/crop-operations.ts:1610`, `:1694` | source-verified | Pass |
| Timing injury to the stand | `weedPassTimingOutcome` `:1625`; `sprayDamage` patch `:1699` | source-verified | Pass |
| Persisted mechanical resistance stamp | `weedResistanceForOrder` `:178`; stamp patch `:1641` | source-verified | Pass |
| Resistance discount applied in the same pass | `efficacyShare` `:1642` | source-verified | Pass |
| Non-row crop refused | `HOE_NON_ROW_CROP` `registry-work-order-activation.ts:863` | source-verified | Pass |
| Clean field refused | `WEED_PRESSURE_BELOW_THRESHOLD` `:911` | source-verified | Pass |
| Oversized weeds refused | `WEED_TOO_LARGE_FOR_MECHANICAL` `:926` | source-verified | Pass |
| Herbicide-resistance treadmill moves when chemical is skipped | — | source-verified | **No (WEED-01)** |
| Effect survives into yield settlement | `weedSeedbank` persisted; yield reads it | source-verified | Pass |

## Trace

`start_work_order weed` → activation gate → progress → completion → `weedToolForOrder` → `weedToolDecision` → `weedResistanceForOrder` → seedbank update + injury + stamp → field persists → later yield/weed pressure.

## Specifics and gaps

- **WEED-01:** the `weedResistance` stamp is a mechanical same-mode streak (and a cross-field carrier through an uncleaned machine); it does not reduce the chemical herbicide-resistance state. Choosing cultivation over spraying does not relieve resistance pressure.
- **HOE-01:** the row-spacing/canopy refusal set is still incomplete; timing injury is applied rather than refused in some cases.
