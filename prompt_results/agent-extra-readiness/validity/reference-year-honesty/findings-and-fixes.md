# Findings and fixes - reference-year honesty

Ranked Critical / High / Medium / Low. No Critical or High findings. Evidence classes as labelled. No dispatcher probe was authorized.

## Positive result (not a finding)

The suspected seam "the check compares only the recorded `profitable` boolean" is **not confirmed**. `scripts/check-reference-year.ts:211-228` compares `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`, and `186-210` compares `finalHash`, `profitable`, `outcome`. Numeric drift fails the check.

## F-03-01 - Committed artifact is parsed without validation

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `scripts/reference-year-common.ts#readReferenceArtifact` (`reference-year-common.ts:62-67`).
- **Why:** it returns `JSON.parse(...) as Record<string, unknown>`. No schema or field-type validation; consumers use `as` casts and ad-hoc `Array.isArray` checks. A truncated or hand-edited artifact can reach arithmetic comparisons with `undefined` and produce confusing drift rather than a clear "artifact malformed" error.
- **Exact fix:** validate the artifact shape after parsing (kind, schemaVersion, years, seeds equals `REFERENCE_SEEDS`, attempts array with numeric NAV/profit/lots and string hash/outcome) and throw a typed error naming the bad field.
- **Positive regression:** a valid committed artifact loads unchanged.
- **Negative regression:** an artifact with `profitCents: "x"` must fail at read time with a field-specific error.

## F-03-02 - V5 reference policy evidence is self-attested and disconnected from the reference year

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (`gates.ts:138-142`), `#evaluateReference` (`gates.ts:841-854`), `#ValidityVerifiers` (`gates.ts:100-125`).
- **Why:** V5 trusts a caller-supplied `{ticks, navCents, viable}` object. It checks the clock-derived horizon (1,460 ticks), finite NAV and `viable`, but never runs the reference year or reads `docs/reference/scripted-year-baseline.json`. There is no `verifyReference` hook. A hand-authored object passes even if the committed reference artifact is missing or drifted.
- **Exact fix:** add a `verifyReference` verifier that recomputes the reference policy (or reads the committed artifact via `readReferenceArtifact` and checks NAV/ticks), and require it on the publication path.
- **Positive regression:** V5 passes only when the recomputed reference matches.
- **Negative regression:** a claimed NAV that disagrees with the reference run fails V5.

## F-03-03 - Drift verdict is a release step, not a validity/publication input

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `scripts/release.ts#RELEASE_COMMANDS` (`release.ts:183`), `#writeReleaseJson` (`release.ts:451-523`), `scripts/validity-gates.ts` (`main`, `runCollection`).
- **Why:** `reference:check` is one command in the release sequence, so a nonzero exit blocks `runReleaseWorkflow`. But the verdict does not appear in the validity collection, in `dist/release.json`'s `validity` block (`release.ts:497-506`), or in `farmbench publish`. A direct publication through the CLI is therefore unaffected by reference-year drift, and reviewers of `release.json` cannot see the verdict.
- **Exact fix:** capture the reference-check result and record it in `dist/release.json` (and optionally as a V5 verifier input), so the drift verdict is a first-class gating status rather than console output.
- **Positive regression:** `release.json` contains `referenceYear: { pass: true }` on success.
- **Negative regression:** drift makes both the step and the recorded status fail.

## F-03-04 - `PUBLISHED_PROFITABILITY_FLOOR_CENTS` is not a profitability floor

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` (`check-reference-year.ts:25-26`), used at `160-175`.
- **Why:** it is 1 cent and only enforces consistency between the `profitable` boolean and the profit sign. The name suggests the check rejects unprofitable years, which it deliberately does not. Documented at `lat.md/validity-evidence.md:11`, but the identifier is misleading.
- **Exact fix:** rename to `PROFITABILITY_FLAG_CONSISTENCY_CENTS` (or add a doc comment at the declaration).
- **Positive regression:** unchanged behavior.
- **Negative regression:** a `profitable: true` with 0 cents still fails.

## F-03-05 - Prose drift check couples the verifier to exact formatted text

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/check-reference-year.ts` (`profitText`, `proseSources`, `232-257`).
- **Why:** the full check fails if `README.md` or `lat.md/validity-evidence.md` does not contain the exact formatted profit line `seeds 1–3: ... cents`. A harmless docs rewording fails reference verification for a non-economic reason, and the check skips it in partial mode.
- **Exact fix:** match on a stable marker or parse the number independently, and report prose drift as a separate non-gating warning.
- **Positive regression:** current docs pass.
- **Negative regression:** an actually stale profit number is still detected.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |
