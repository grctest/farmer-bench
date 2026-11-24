# Stage 2 — Agritourism

**Current state: works.**

`offer_agritourism` enforces season/headcount/owner-hour caps and the >20-head non-crop insurance gate through `nonCropCoverageForAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:15,237`; helper `src/farmbench/engine/programs.ts:682-702`), which decodes `noncrop_policy:` applications and checks policy activity. A crop-only policy no longer unlocks the offering (DA-1 FIXED). Standing-scaled gross and balanced labour postings are real state mutations (`:214-349`), and `INSURANCE_REQUIRED` carries `enablingTool: 'enroll_non_crop_policy'`. Source-verified, runtime not re-probed.
