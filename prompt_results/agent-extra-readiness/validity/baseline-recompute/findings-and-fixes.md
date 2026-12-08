# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 1, Low 3.

Enhancement pass: 3 confirmed (BASE-01..03), 1 corrected (BASE-04 scope), 0 invalidated, 0 new; counts unchanged.

## BASE-01 — Trust-based `evaluateBaselineReleaseGate` remains exported (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` (210-237).
- Re-verified: `baselines.ts:210-237` (source-verified); its only source caller is `evaluateRecomputedBaselineReleaseGate` (`:281`). `public/ops-validity.ts:12-16` exports `COMMITTED_BASELINE_GATE_INPUT`, `evaluateRecomputedBaselineReleaseGate` and `parseBaselineGateInput`, but not `evaluateBaselineReleaseGate`.
- Why: it accepts supplied NAV values as truth. Its only production caller is the recompute gate (which passes verified NAV), but it is exported and could be imported directly. No public barrel exports it, so exposure is internal-only.
- Exact fix: stop exporting it (make it module-private), or require a `verified: true` brand only the recompute gate can set.
- Fix assessment: **Valid as written**; the brand should also cover the strict gate's `RecomputedBaselineOptions.recomputeSurvivalistNav` override, which lets a direct caller supply the "verified" heuristic NAV (the test at `tests/unit/validity/recompute.test.ts:241-250` does exactly that).
- Improved fix: make `evaluateBaselineReleaseGate` module-private and give `evaluateRecomputedBaselineReleaseGate` a branded verified-input type. Keep the `recomputeSurvivalistNav` override behind a test-only parameter (e.g. require the `days`/override pair to be supplied together with an explicit `allowOverridesForTests` brand that the release script never sets).
- Regression (positive): `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT).pass === true` when hashes are current.
- Regression (negative): a fabricated favorable input fails through the strict gate with a mismatch string.

## BASE-02 — File-supplied baseline seeds are not bound to the committed seed set (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#parseBaselineGateInput` (147-203); `scripts/validity-gates.ts:614-628`.
- Re-verified: `baselines.ts:147-203` still returns whatever seeds the file names, and `scripts/validity-gates.ts:618-628` still feeds any `--baseline <file>` to the recompute gate (source-verified). `scripts/baseline-emit.ts:58-71` likewise accepts arbitrary `--seed`/`--days` and can validate them.
- Why: `--baseline <file>` recomputes whatever seeds the file names. Because the baseline is re-run, the NAV is genuine for that seed, but a caller can pick a seed whose operator baseline is easy to beat. Only the literal `committed` input is seed-pinned.
- Exact fix: compare supplied seeds against the committed seed set (or reject anything other than `committed`), e.g. require `seed ∈ {'1'}` and `driverId` rows to match `COMMITTED_BASELINE_GATE_INPUT`.
- Fix assessment: **Valid as written**. `COMMITTED_BASELINE_GATE_INPUT` pins seed `'1'` for `null`, `cash_out` and the survivalist NAV (`baselines.ts:110-133`).
- Regression (positive): a file reproducing the committed rows passes.
- Regression (negative): a file with seed `'999'` (or an extra seed) fails with an explicit "seed not committed" failure.

## BASE-03 — Heuristic finalHash is never verified (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#recomputeHeuristicNavs` (294-333).
- Re-verified: `recomputeHeuristicNavs` (294-333) reads only `.navCents` from the survivalist run (`:312-315`) and `survivalistNavBySeed` carries only NAVs (`:110-112`, `:132`) (source-verified).
- Why: only NAV is compared for the survivalist run; a run with the same NAV but a different terminal state would pass.
- Exact fix: include `survivalistHashBySeed` in the committed input and compare `runLifecycleDriver(...).finalHash` exactly.
- Fix assessment: **Valid as written**; `parseBaselineGateInput` must learn the new field and keep failing closed when it is absent.
- Regression (positive): matching NAV and hash passes.
- Regression (negative): matching NAV with a wrong hash fails.

## BASE-04 — Inconsistent tolerance and overridable horizon (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts:104` (`HEURISTIC_NAV_TOLERANCE_CENTS`), `:252` (`days = options.days ?? 365`), `:266` (exact baseline NAV compare).
- Re-verified: `HEURISTIC_NAV_TOLERANCE_CENTS = 1` at `:104`, `days = options.days ?? 365` at `:252`, exact operator compare at `:266`, tolerant heuristic compare at `:324-329` (source-verified).
- Correction (enhancement pass): the committed artifact *does* record its horizon - `scripts/baseline-emit.ts:75-82` writes `days` - but `parseBaselineGateInput` (`baselines.ts:147-203`) discards unknown fields, so the gate never sees it, and `baseline-emit.ts:71` actively passes a CLI `{ days }` override. The defect is a discarded horizon, not an unrecorded one.
- Why: operator NAV is exact while heuristic NAV gets 1 cent; and `days` can be overridden, so a baseline artifact could be validated on a non-365 horizon without that horizon being recorded in the committed input.
- Exact fix: use one documented tolerance policy and pin `days` (record it in `COMMITTED_BASELINE_GATE_INPUT`; reject an override that differs).
- Fix assessment: **Valid as written**; additionally, have `parseBaselineGateInput` carry the artifact's `days`/`seed` and compare them with the committed values instead of silently dropping them.
- Regression (positive): 365-day committed input passes.
- Regression (negative): `{ days: 30 }` fails unless the committed input declares 30.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| BASE-01 | Confirmed; fix valid, improved to cover the recompute override |
| BASE-02 | Confirmed; fix valid |
| BASE-03 | Confirmed; fix valid |
| BASE-04 | Corrected (scope): horizon is recorded then discarded |

Evidence classes: all items source-verified with file:line; 0 runtime-probed, 0 committed-artifact, 0 historical. The baseline rerun was not re-probed.
