# Stage 8 — NAV and asset treatment — flower budget

Verdict: **Functional**. A flower cooler is now a registered infrastructure asset kind with a cost basis and is counted once in NAV; the prior FBE-05 finding is resolved. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `flower_cooler` registered kind | source-verified | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:150` | **FBE-05 NOW-FIXED** |
| Cost basis and failed-kind derate | source-verified | `infrastructure-assets.ts:246-260,962` | present |
| NAV counts infrastructure assets once | source-verified | `scoring.ts:557-564` (`infrastructureAssetNavValueCents` as named sub-bucket of structures) | present |
| Receivables/inventory reconcile | source-verified | `computeNav` / `computeDetailedNav` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | build/register cooler tool |
| Exact schema | no caller asset value |
| Registration / availability | infrastructure domain |
| Handler | posts build cost once, registers asset |
| Engine mutation | structure + infrastructure asset |
| Scheduler/Night caller | `advanceInfrastructureNight` derate |
| Persisted state / invariants | asset kind, condition, no resale double count |
| Observation / alert | infrastructure notices |
| Ledger / NAV settlement | build cash posting; NAV basis once |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureAssetNavValueCents`, `computeDetailedNav` |
| Evidence class | source-verified |

## Findings raised here
**FBE-05 resolved**. Residual note: a distinct grading/packing line is still not an infrastructure asset kind (Low, covered by FBE-02 cost-stack gap).
