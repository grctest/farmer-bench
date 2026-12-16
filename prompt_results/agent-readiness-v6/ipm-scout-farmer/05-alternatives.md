# Stage 5 - Alternatives

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `release_beneficials`, `start_work_order operation=weed tool=weeder|hoe` registered |
| Reachable | Pass - targeted pest present, tool compatible |
| Executed | Pass (source) - release/work order |
| Effective | Pass (source) - suppression and seedbank mutation are real |
| Observable/recoverable | Pass - target mismatch refused |
| Settled/durable | Pass (source) - bounded active releases |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Release posts purchase and stores a capped record | `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#MAX_BENEFICIAL_RELEASES_PER_FIELD` | SV |
| Only active releases count | `#isActiveBeneficialRelease` | SV |
| Suppression floors at 0.4 | `#MIN_SUPPRESSION`, `#beneficialSuppression` | SV |
| Target must match the crop guild | `#beneficialTargetsCrop` | SV |
| Mechanical weed decision is staged and priced | `src/farmbench/engine/application-constraints.ts#weedToolDecision`, `#WEED_TOOL_ECONOMICS` | SV |
| Mechanical control charges through agronomy | `src/farmbench/engine/agronomy.ts#weedCompletionCharges` | SV |

## Trace

- Tools: release, start weed order.
- Availability: M/A/E, target present.
- Handler mutation: release record, seedbank on completion.
- Night: expiry.
- Persisted state: capped releases.
- Observation: active release view.
- Ledger/NAV: purchase and operation cost.
- Rejection/recovery: no targeted guild refused before ledger.

## Notes

Releases feed `fieldPestQuality` as an optional trailing factor, so runs without releases are bit-identical.
