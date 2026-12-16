# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The transforms are pure and deterministic for a fixed seed, so a probe can compare full vs noisy/delayed/missing views byte-for-byte and also compare the canonical state hash before/after - which must be identical because the transforms never touch state.
- `observabilityReportKey` gives a stable grouping key for evidence.
- `lat.md/providers.md#Fidelity and perturbation` states the view-only boundary, and `lat.md/runner-internals.md` records the dispatcher application, so the intent is documented.

## What is broken or missing

- The only metamorphic relation in the committed suite is the observability-neutrality check mentioned in `lat.md/validity.md#Exploits, metamorphic, and counterfactual` ("verifies neutrality of options, NPCs, delegation, difficulty, and observability" in `runAdvancedSystemsExploitChecks`), which is a narrow engine-level check. There is no committed artifact proving, per level, that state hashes are equal and views differ (or that missing counts reconcile).
- The missing-count desync (stage 6) would not be caught by a state-hash comparison, since it is a view-only inconsistency.

## Fix

- Add a unit test per level: (a) `stateHash` identical across levels for the same seed/calls; (b) full vs noisy: same ids/counts, different values; (c) delayed: no notice dated today; (d) missing: `noticeCount === notices.length` and `actionableNotices <= notices.length`.
