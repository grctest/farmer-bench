# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F48-1 (Medium) — V10 is not mandatory in the lower-level release-gate API

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates` (`:534-536`), `#validityReleaseReport` (`:559-568`), `#MANDATORY_GATE_IDS` (`:287-298`); `src/farmbench/validity/evidence.ts#buildValidityEvidence` (`:154-156`).
- **Why:** V10 is appended only when `evidence.v10` exists, `publishable` is `results.every(pass)` over the emitted gates, and `MANDATORY_GATE_IDS` omits V10-V12. `buildValidityEvidence` omits `v10` unless a `rankedAttemptCount` is supplied. A caller that builds evidence directly and calls `validityReleaseReport` can therefore get `publishable:true` for a one-run board; `validityEvidenceComplete` does not catch it either (it checks the mandatory set). The CLI path avoids this because `evaluatePublicationGate` force-injects `v10` (default 0) at `src/farmbench/validity/publish-gate.ts:153-160`, and the strict profile requires all 13 gates (`:72-76`).
- **Exact fix:** keep V10-V12 conditional for diagnostic callers, but make every publication-capable entry point require the strict set (the CLI already does). If a global change is kept, set `v10` unconditionally in `buildValidityEvidence` (default 0) and add V10 to `MANDATORY_GATE_IDS`, then update `lat.md/scoring.md` and the non-ranked evidence builders (`ranked:false` counterfactual archives) in the same change.
- **Positive regression scenario:** `validityReleaseReport(buildValidityEvidence({...full evidence, no rankedAttemptCount}), verifiers)` returns `publishable:false` with V10 failing.
- **Negative regression scenario:** a board with `runCount >= 5` per model still passes V10 and the other gates unchanged.

## F48-2 (Low) — `stanceSeparability` absent fails open

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts:722-727` (within `evaluateFairness`).
- **Why:** `stanceSeparable = stanceSeparability === undefined || separable === true`, so missing stance-separability evidence passes V1, unlike every other V1 input (knobs, hashes, verifiers), which fail closed.
- **Exact fix:** make `undefined` fail (`stanceSeparability?.separable === true`) under the strict/release profile, or document the exception explicitly if absence is intentional.
- **Positive regression scenario:** V1 fails when stance evidence is absent under the strict profile.
- **Negative regression scenario:** `separable: true` still passes.

## F48-3 (Low) — Board entries without a valid `runCount` are silently dropped

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (`:172-187`); `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard` (`:18-44`).
- **Why:** both readers keep only entries whose `runCount` (or `usage.runCount`) is a safe integer and take `Math.min` of the survivors. A mixed board `[{runCount: 5}, {runCount: null}]` yields 5 and passes V10, even though one entry has no provable attempt count. Only an entirely invalid board falls back to 0.
- **Exact fix:** treat any entry without a valid `runCount` as 0 (fail closed), or validate the board against the season schema and reject malformed entries; apply the same rule to the leaderboard warning.
- **Positive regression scenario:** a board containing one valid 5-run entry and one null-count entry must fail V10 (effective count 0).
- **Negative regression scenario:** a board where every entry has a valid count keeps the current minimum behaviour.

## F48-4 (Low) — Prompt cites a doc file that does not exist

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** prompt section 1 cites `lat.md/remediation-state.md#Publication and validity`; no such file exists in `lat.md/`, and the live publication rules are in `lat.md/validity.md#Publication gates` and `lat.md/validity-evidence.md`.
- **Why:** an auditor following the prompt finds nothing at the cited path.
- **Exact fix:** update the prompt reference (operator-owned) or restore the section; this audit does not edit `lat.md`.
- **Positive regression scenario:** the reference resolves in `lat locate`.
- **Negative regression scenario:** none.

## Summary

Counts: Critical 0 · High 0 · Medium 1 · Low 3. All findings source-verified; none runtime-probed.
