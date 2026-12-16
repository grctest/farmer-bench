# Stage 2 - Profiles (targets, efficacy, cost, persistence)

Verdict: **Fully functional** (published), with a coverage gap carried to stage 3. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `BENEFICIAL_PROFILES` is published through status and the pest desk.
| Reachable | pass | Read-only.
| Executed | pass | Each profile publishes `targetPestIds`, `efficacy`, `costCentsPerAcre`, `persistenceDays`.
| Effective | pass | The same table is the authority used by release matching and suppression math (`beneficialTargetsCrop`, `beneficialSuppression`).
| Observable / recoverable | pass | The price charged is `field.acres × costCentsPerAcre`, the published rate.
| Settled / durable | n/a | Read-only.
| Repeatable / economical | pass | Deterministic.

## Trace

- Engine: `BENEFICIAL_PROFILES`, `beneficialInputProductId`.
- Observation: pest desk beneficial catalogue.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

The catalogue is small: four organisms targeting `soybean_aphid`, `corn_rootworm` and `gray_leaf_spot`. That is a coverage finding (BI-02), not a profile-table defect.
