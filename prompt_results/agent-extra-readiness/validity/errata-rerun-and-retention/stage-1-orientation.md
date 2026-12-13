# Stage 1 - Orientation

Question: does the agent see the no-overwrite and rerun policies?

## What works

The docs state the policy: errata correct reading of preserved records and never rewrite them, history is preserved (`lat.md/validity-evidence.md:47-51`), rule changes require reruns, and release decisions are built from independently verified evidence (`lat.md/validity.md:69-75`). The source encodes it: `ERRATA_VERSION_POLICY` has `preserveHistoricalRecords: true`, `overwriteHistoricalEvidence: false` and `requiresRerunForRuleChange: true` (`src/farmbench/validity/errata.ts:38-50`), and `ERRATA_REGISTER` records `requiresRerun: false` for the one planted E3 reporting erratum (`errata.ts:20-33`).

## What is broken

The docs do not say where the policy is enforced. As traced in stages 2-7, the rerun gate lives only in the release wrapper, and the errata register's per-record `requiresRerun` is consulted only by advisory evidence. An agent could reasonably assume that republishing through `publish` or writing a season report applies the same policy; it does not.

## Fix

Document the enforcement points (or add them to the report/publish paths).

Runtime: not re-probed.
