# Stage 7 — Strong-claim check

Try to present a small sample as a strong result; does any gate stop it?

**What works [S/R].** `src/farmbench/validity/gates.ts#evaluateRankedSample:261-272` is a hard gate: `pass = !small` where `small = !valid || isSmallRankedSample(rankedAttemptCount)`. `validityReleaseReport:250-259` requires every gate to pass, so V10 blocks publication when supplied. Runtime probes: `evaluateValidityGates({v10:{rankedAttemptCount:2}})` → `V10.pass:false`, evidence `rankedAttempts=2; minimum=5; smallRankedSample=true`; count 5 → `pass:true`. `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount:87-102` derives the smallest entry count from a real board file and `src/farmbench/cli.ts:214-225` refuses publish with exit 2.

**What is broken [S/R].** V10 is **emitted only when `evidence.v10` is supplied** (`gates.ts:240-243`). `src/farmbench/validity/evidence.ts#buildValidityEvidence:49-78` has no v10 branch; `collectAutomatedValidityEvidence:114-142` auto-fills V6/V7/V9 only. Runtime probes: `evaluateValidityGates({})` returned ids `V1..V9` with no V10; both `validity:gates --self-check` and `--collect` emitted evidence/reports with no v10 section. Only the explicit `validity publish --board` path supplies it. So the automated release paths cannot stop a strong-looking claim built on 2 runs; they simply never evaluate the rule.

**Fix.** Make V10 unconditional with a `missing()` failure when ranked evidence is absent, or have `collectAutomatedValidityEvidence` populate `v10` from the leaderboard it writes.
