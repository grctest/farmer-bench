# Stage 6 — Trust probe

Supply a favorable NAV/finalHash/heuristic with no rerun artifact and see whether it is accepted as truth.

**Result [S/R]: the suspected trust seam is CLOSED in the strict gate.** `evaluateRecomputedBaselineReleaseGate` always re-runs the operator rows (`src/farmbench/validity/baselines.ts:260-264`) and the survivalist heuristic (`:307-310`); a favorable supplied number is compared and rejected. Runtime probes in this audit:

- `navCents: 1`, `finalHash: 'made-up'`, heuristic `1` → `pass:false`, three failures including `evidence mismatch` and `heuristic mismatch`.
- heuristic `9_999_999_999_999` with otherwise honest rows → `pass:false` (heuristic recomputed as `15075711c`).
- `recomputeSurvivalistNav: null` → `pass:false`; disabling recompute fails closed.

**What still trusts claims [S].** `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate:210-237` (non-strict) reads `baseline.navCents` and `survivalistNavBySeed` verbatim; it is exported and reachable from any internal caller, though its live callers are only the strict gate and tests. The CLI has no mode that calls it directly. `runOperatorBaselines` and `compareBaselines` remain published helpers with zero callers, so there is no repo-owned way to produce a trusted baseline artifact — an operator must hand-author the JSON, which is exactly the trust surface the strict gate then verifies.

**Fix.** Keep the strict gate as the only exported release entry, make the non-strict helper private, and add a `baseline:emit` command that produces the artifact from `runOperatorBaselines` + survivalist recompute so hand-authored evidence is never required.
