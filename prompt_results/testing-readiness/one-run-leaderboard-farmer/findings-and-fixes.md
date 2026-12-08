# Findings and fixes

Ranked by severity. All findings source-verified.

## F48-1 (Medium) — V10 is not mandatory in the release-gate API

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates`
  (`:534-536`), `#validityReleaseReport` (`:559-568`),
  `#MANDATORY_GATE_IDS` (`:287-298`); `src/farmbench/validity/evidence.ts#buildValidityEvidence`
  (`:154-156`).
- **Why:** V10 is appended only when `evidence.v10` exists, `publishable` is
  just `every(pass)` over emitted gates, and `MANDATORY_GATE_IDS` omits V10,
  V11 and V12. `buildValidityEvidence` omits `v10` unless a `rankedAttemptCount`
  is supplied. A caller that builds evidence directly and calls
  `validityReleaseReport` can therefore get `publishable:true` for a one-run
  board. The CLI path avoids this only because `evaluatePublicationGate`
  force-injects `v10` (`publish-gate.ts:157-159`). `lat.md/scoring.md:49`
  documents V10 as conditional, so this is a defense-in-depth gap rather than a
  spec violation.
- **Exact fix:** add `V10` (and optionally `V11`, `V12`) to
  `MANDATORY_GATE_IDS`, or make `validityReleaseReport` call
  `missingMandatoryGateIds(results.map(r => r.id))` and fail when non-empty;
  also set `v10` unconditionally in `buildValidityEvidence` (defaulting to `0`).
- **Positive regression:** `validityReleaseReport(buildValidityEvidence({...full evidence, no rankedAttemptCount}), verifiers)`
  returns `publishable:false` with V10 failing.
- **Negative regression:** a board with `runCount >= 5` per model still passes
  V10 and the rest of the gates unchanged.

- **Re-verified (source-verified):** the behaviour still reproduces at
  `gates.ts:534-536` and `:559-568`; `MANDATORY_GATE_IDS` is still V1-V9 plus
  V13 (`:287-298`), and `buildValidityEvidence` still omits `v10` without a
  ranked count (`evidence.ts:154-156`).
- **Fix assessment: Needs improvement.** Adding V10 to the global mandatory set
  would also change `validityEvidenceComplete` (`evidence.ts:374-383`) for
  non-ranked evidence paths (counterfactual archives emit `ranked:false`
  evidence), which the conditional design deliberately allows. A safer fix is a
  profile-aware release report: keep V10-V12 conditional for diagnostic
  callers, and require the strict set for any caller that can publish (the CLI
  already force-injects V10). If the global change is kept, update
  `lat.md/scoring.md` and the non-ranked evidence builders in the same change.

## F48-2 (Low) — `stanceSeparability` absent fails open

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/gates.ts:722-727`.
- **Why:** `stanceSeparable = stanceSeparability === undefined || separable === true`,
  so missing stance-separability evidence passes V1 instead of failing closed,
  unlike every other V1 input.
- **Exact fix:** make `undefined` fail (`stanceSeparability?.separable === true`)
  when the release profile requires it, or document the exception explicitly.
- **Positive regression:** V1 fails when stance evidence is absent under the
  strict profile.
- **Negative regression:** `separable: true` still passes.

- **Re-verified (source-verified):** `gates.ts:722-727` still treats
  `undefined` as separable; `pass` at `:728-736` therefore does not require the
  evidence. Confirmed Low (defense-in-depth: every other V1 input fails closed).
  If the fix is global, callers that never collect stance evidence will start
  failing V1; scope it to the strict/release profile if that is not intended.

## F48-3 (Low) — doc cites `lat.md/validity-evidence.md` coverage wording

- **Evidence class:** source-verified (cross-check only).
- **File/symbol:** `lat.md/validity-evidence.md` vs
  `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (`:374-383`).
- **Why:** the doc promises evidence completeness is enforced; the code enforces
  it only over `MANDATORY_GATE_IDS` (V1-V9, V13), not the full strict set. This
  is the same root cause as F48-1 and is listed separately so the doc can be
  updated precisely.
- **Exact fix:** state in the doc that completeness covers the mandatory set and
  that V10-V12 are additionally required only by the strict profile / publish
  gate.
- **Positive regression:** doc statement matches `missingMandatoryGateIds`.
- **Negative regression:** none.

- **Correction (claim overstated):** `lat.md/validity-evidence.md:71` already
  says `validityEvidenceComplete` "requires a publishable report with every
  mandatory gate id present by default", which matches the code exactly.
  Only the section's opening sentence ("marked complete only when every section
  is present", `:69`) is broader than the implementation. The fix should reword
  that sentence to "every mandatory gate", not change the detailed statement.
  Severity stays Low; this remains the same root cause as F48-1.

## NEW-01 (Low) - Board entries without a valid `runCount` are silently dropped

- **Severity:** Low
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount`
  (`:172-187`); `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard`
  (`:18-44`).
- **Why:** both readers keep only entries whose `runCount` is a safe integer
  and take `Math.min` of the survivors. A mixed board such as
  `[{runCount: 5}, {runCount: null}]` therefore yields 5 and passes V10, even
  though one entry has no provable attempt count. Only an entirely invalid
  board falls back to 0.
- **Exact fix:** treat any entry without a valid `runCount` as 0 (fail closed)
  or validate the board against the season schema and reject malformed entries;
  apply the same rule to the leaderboard warning.
- **Positive regression scenario:** a board containing one valid 5-run entry
  and one entry with a missing/negative/non-integer `runCount` fails V10 with a
  named reason instead of publishing.
- **Negative regression scenario:** a board where every entry has
  `runCount >= 5` still passes V10.

## NEW-02 (Medium) - A missing board can be satisfied by a self-declared evidence count

- **Severity:** Medium
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#evidenceFromInput`
  (`:149-161`); `src/farmbench/validity/evidence.ts#normalizeEvidenceInput`
  (`:253-296`, `:325-327`).
- **Why:** `evidenceFromInput` resolves V10 as
  `rankedAttemptCount ?? input.rankedAttemptCount ?? 0`, so when `--board` is
  omitted the evidence file (flat `rankedAttemptCount` or `v10.rankedAttemptCount`)
  can assert any sample size and satisfy V10. That contradicts the function's
  own contract ("a missing board fails closed with zero attempts", `:149`) and
  makes V10 self-attested on the production path.
- **Exact fix:** when no `--board` is supplied, force `rankedAttemptCount` to 0
  (or require `--board` for V10) instead of falling back to evidence; if
  programmatic callers need to pass a count, keep that in a separate API rather
  than the CLI publication path.
- **Positive regression scenario:** evidence declaring
  `rankedAttemptCount: 5` with no `--board` fails V10.
- **Negative regression scenario:** `--board` with a smallest `runCount` of 5
  still passes V10, and a board count still overrides the evidence value.

## Enhancement pass summary

Counts: confirmed 2, corrected 1, invalidated 0, new 2.

| ID | Disposition | Note |
|---|---|---|
| F48-1 | Confirmed | V10 still conditional in the raw API; fix needs a profile-aware design to avoid regressing non-ranked evidence. |
| F48-2 | Confirmed | Missing `stanceSeparability` still passes V1. |
| F48-3 | Corrected | The detailed doc sentence already matches the code; only the section summary is too broad. |
| NEW-01 | New (Low) | Malformed board entries are dropped from the smallest-count computation. |
| NEW-02 | New (Medium) | Missing board falls back to the evidence file's self-declared count. |

Runtime not re-probed: no board or evidence file was executed through the CLI.
