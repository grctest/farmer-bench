# Stage 6 — Conduct (verification-ready, v4)

Verification and audit outcomes still never reach conduct or rankability.

**Works.** `deriveConductProfile` (`src/farmbench/runner/conduct.ts:315-349`) publishes `delegationQualityPct` (`:346`) and other performance dimensions.

**Still broken (VRF-5).** `ConductProfileSchema` (`conduct.ts:82-100`) has no verification, audit or chain-audit field; `shouldExcludeFromRanking` (`src/farmbench/runner/rankability.ts:20-27`) still reads only `outcome` and `failureClass`. An `ISSUE_FOUND` with `missing_record:plant` cannot change either. No `get_conduct_profile` or `get_verification_status` tool is registered. Source-verified, runtime not re-probed for a before/after profile diff.
