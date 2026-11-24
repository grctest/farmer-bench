# Stage 2 — Coverage

**Current state: works — the v1/v2 money faucets stay closed.**

`enroll_insurance` derives APH, price, premium rate and RMA deadlines from `RMA_CROP_PROFILES`, restricts coverage to the catalog set, enforces `salesClosingDay`, and returns caller overrides in `ignoredArgs` (`src/farmbench/tools/registry/insurance.ts:57-142`). `enroll_non_crop_policy` derives `requiredCents = sumInsured × 80%` with a coinsurance cap.

**Open discovery gap (RF-19).** A non-crop policy can still be enrolled with an arbitrary `policyId`; `insuredAssetValueCents` matches only real machine/equipment/structure ids (`src/farmbench/engine/non-crop-insurance.ts:~387-408`), so such a policy can never yield a documented loss. The enrollment description does not state this requirement. **Fix:** validate the asset link at enrollment and document it. Source-verified, runtime not re-probed.
