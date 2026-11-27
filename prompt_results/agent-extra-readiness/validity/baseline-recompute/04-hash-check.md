# Stage 4 — Hash check

The recomputed `finalHash` must be compared against the supplied `finalHash`, with mismatches detected and blocking.

**What works [S/R].** `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:265-272` compares `measured.finalHash !== baseline.finalHash` alongside NAV, appending a single `evidence mismatch` failure that prints both supplied and recomputed values. The comparison is on the driver's `DriverResult.finalHash` from `runLifecycleDriver` (`:260-264`), not on a doc literal. Runtime probe: a row with `navCents: 1`, `finalHash: 'made-up'` failed with `null:1 evidence mismatch (supplied nav=1 hash=made-up; recomputed nav=12083605 hash=26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf)`. With the committed sentinel, null:1's supplied hash `f7cc8a0e…` also fails against recomputed `26d5020f…`.

**What is broken [S].** The hash check is conjunctive with the NAV check and uses the same failure string, so an operator cannot tell which dimension drifted without recomputing both. More importantly, `baseline.outcome` is parsed (`:176`, `:186`) but never compared: `measured.outcome` from `runLifecycleDriver` is discarded (`:265-272`). An outcome claim can contradict the recomputed run without a failure. There is no hash of the driver/seed/horizon triple bound into the sentinel, so a mismatched hash is reported but not attributable to a specific engine version.

**Fix.** Split the condition into separate `nav mismatch` / `hash mismatch` / `outcome mismatch` failures, include `measured.outcome !== baseline.outcome` in `:265-272`, and add `engineBuildHash`/`catalogHash` to the sentinel so hash drift can be attributed.
