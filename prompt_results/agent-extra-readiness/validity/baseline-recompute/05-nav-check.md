# Stage 5 — NAV check

The recomputed NAV must be compared against both the supplied operator NAV and the supplied survivalist heuristic NAV.

**What works [S/R].** `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:265-272` compares `measured.navCents !== baseline.navCents`. `#recomputeHeuristicNavs:315-325` compares supplied heuristic NAV to the recomputed survivalist NAV with `HEURISTIC_NAV_TOLERANCE_CENTS = 1` (`:104`), and only writes `verifiedNav[seed] = measured` on a match. `evaluateBaselineReleaseGate` then uses `verifiedNav`, so beatability is decided from measured numbers. Runtime probes: fabricated heuristic `9_999_999_999_999` → `pass:false`, `heuristic mismatch (supplied nav=9999999999999c; recomputed nav=15075711c)`; `recomputeSurvivalistNav: null` → `pass:false`, `1: heuristic recompute unavailable`.

**What is broken [S/R].** The committed sentinel's NAVs are stale (see stage 3), so every legitimate `--baseline committed` run reports `pass:false`. A subtle consequence: when the heuristic mismatches, `verifiedNav` omits that seed, so `evaluateBaselineReleaseGate:222-224` adds `null:1 missing heuristic` / `cash_out:1 missing heuristic` — misleading failures that make a single upstream issue look like three. The probe on the committed sentinel shows exactly this five-failure pattern.

**Fix.** Emit both supplied and measured values in a structured `mismatches[]` array rather than only prose; short-circuit `evaluateBaselineReleaseGate` when any heuristic recompute failed so the failure list does not duplicate; regenerate the committed NAVs with a reviewed emitter.
