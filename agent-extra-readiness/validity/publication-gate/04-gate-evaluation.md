# Stage 4 — Gate evaluation

## Question

Trace evaluation over all V1–V9 gate IDs; is every id exercised, not just a subset?

## Intended contract (docs)

`lat.md/validity.md#Publication gates` defines nine gates covering horizon, fairness, outcomes, archives, golden coverage, reference policy, exploits, dominance, calibration, and security. `lat.md/scoring.md#Rankability and validity gates` says V1–V9 check horizon, fairness evidence, outcome handling, and basis consistency before leaderboard counts.

## What works

- `src/farmbench/validity/gates.ts#evaluateValidityGates:182-235` returns exactly nine results in stable V1→V9 order via `gate(id, ...)`. Probe `gateIds: ['V1',...,'V9']` from both the self-check and the assembled-evidence run; `gatePass: V1..V9 all true` when complete evidence is supplied.
- Each gate has a real evaluator with observable semantics: `evaluateFairness:249-290` (all run knobs must match; seed commitment), `evaluateOutcomes:293-333` (shared `shouldExcludeFromRanking` / `requiresSameSeedReplacement` policy), `evaluateArchives:336-368`, `evaluateGolden:370-384`, `evaluateReference:386-400` (uses `REFERENCE_TICKS = DAYS_PER_CROP_YEAR × PHASES.length = 365 × 4 = 1460`, not a magic literal), `evaluateExploits:402-413`, `evaluateDominance:420-430` (≥4 strategies, ≥4 seeds), `evaluateCalibration:437-458` (waivers only via explicit accept review), `evaluateSecurity:460-472`.
- Missing sections fail closed at `missing():483-485` with evidence 'required evidence was not supplied'. The `--collect` probe showed exactly that for V1,V2,V3,V4,V5,V8.
- Honest checks are possible: V1 mismatch and V3 mismatch/null both fail when verifiers are supplied (tests:73-125; probe `withNullVerifierResults`).

## What is broken or missing for an AI agent

- **The verifier-backed branches are unreachable from the release decision.** V1's independent recompute (`gates.ts:271-278`) and V3's `verifyArchive` loop (`gates.ts:350-357`) only run when a verifier callback is passed. The only production entrypoint, `validityReleaseReport:238-246`, passes none (line 241), so the two branches that implement "recomputed, not trusted" are dead on the release path.
- **Undefined verifier is treated as "nothing to check", not "check failed".** `evaluateFairness:271-278`: `expectedSeedSetHash === undefined` → `commitmentVerified = true`. `evaluateArchives:350`: `if (verifyArchive === undefined) return false;` (i.e. not a failure) followed by a pass on the self-declared flags. This is the exact inversion of the documented fail-closed rule.
- **The unit tests enshrine the fail-open default.** `tests/unit/validity/validity-gates.test.ts:106-109`: `const unverified = evaluateValidityGates(evidence)...; expect(unverified?.pass).toBe(true);` So the test suite would fail if the documented behavior were implemented without updating the test.
- **V5 "reference policy" is a hand-entered tuple.** `ReferencePolicyEvidence` (`gates.ts:109-114`) is trusted as supplied; the probe supplied `{ticks:1460, navCents:21175513, viable:true}` and V5 passed without any run being compared. `lat.md/validity-evidence.md#Baselines` explicitly says the shipped reference is not profitable and the checker does not enforce a profitability floor, so a `viable: true` flag is an assertion, not a measurement.

## Fix

1. In `evaluateValidityGates`, require V1/V3 verifiers: if `verifiers.recomputeCommittedSeedSetHash === undefined` or `verifiers.verifyArchive === undefined`, return a failed gate with evidence 'independent verifier was not supplied'.
2. Update `tests/unit/validity/validity-gates.test.ts:106-109` to expect `false` for the unverified case, and add a `validityReleaseReport` test proving a self-attested V1/V3 cannot publish.
3. Derive `ReferencePolicyEvidence` from the fixed-seed reference run in `scripts/check-reference-year.ts` rather than accepting a caller-supplied `viable` flag.

## Evidence citations

`src/farmbench/validity/gates.ts#evaluateValidityGates:182-235`, `#evaluateFairness:249-290`, `#evaluateArchives:336-368`, `#evaluateReference:386-400`, `#missing:483-485`; `tests/unit/validity/validity-gates.test.ts:106-109`; probes `selfcheck.out` (V1..V9 results), `probe.out` (`gateIds`, `gatePass`, `withNullVerifierResults`).
