# Stage 9 - Pollination contracts and crop sensitivity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | pollination contract tools (`registry-apiary-contracts.ts#manageApiaryContracts`) | source-verified | pass |
| Reachable | `effectiveHives` and `pollinationFactor` consume colony count/health/bloom | source-verified | pass |
| Executed | `contractBloomSpray` derives a spray breach from persisted work orders in the contract window, not a caller label | source-verified | pass |
| Effective | `canonicalPollinationFactor` is shared by flowering-stage tick and harvest completion so a placed hive yields identical realized service at either gate | source-verified | pass |
| Observable | Contract status; apiary quality readouts | source-verified | pass |
| Settled | Booking fee share 0.25 when none delivered, full fee when delivered; once-keyed deposit/refund/settlement | source-verified | pass |

**Verdict.** Partial: the contract chain and breach evidence are live at source; the crop-yield sensitivity magnitudes were not re-probed.
