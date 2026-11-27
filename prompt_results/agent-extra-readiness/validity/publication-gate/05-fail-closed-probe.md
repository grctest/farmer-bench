# Stage 5 — Fail-closed probe

**Verdict: PASS.** With a missing or null verifier result, V1 and V3 fail closed; publication is denied.

**Doc intent.** `lat.md/validity.md#Independent verifiers`: "with no verifier every archive fails, regardless of its own flags"; "a missing verifier result fails closed".

**Source-verified.** `evaluateFairness` (`gates.ts:297-303`): `expectedSeedSetHash = recomputeCommittedSeedSetHash?.() ?? null` and `commitmentVerified = expected !== null && expected === evidence.committedSeedSetHash`; `pass` requires `commitmentVerified` (`:316-321`). Evidence string explicitly reports `verifier missing/present` (`:326`). `evaluateArchives` (`:374-407`): `verifyArchive === undefined` → fail (`:388`); `null` result or `checksumValid !== true` → fail (`:390`); root hash must be a non-empty string equal to the submitted root (`:392-395`). `validityReleaseReport` requires all gates pass (`:250-259`).

**Runtime-probed.**
- `gate.noVerifiers`: `publishable:false`, failed `["V1","V3"]`, V1 evidence `"commitmentVerified=false (verifier missing)"`, V3 `"failed archives (verifier missing): r"`.
- `gate.nullResults` (verifiers present but return `null`): `publishable:false`, failed `["V1","V3"]`.
- `gate.withVerifiers`: `publishable:true`.

**Agent impact.** The suspected cosmetic gate is not present. The probe is a Node-level probe of `validityReleaseReport`, not a CLI publish attempt (bun absent).

**Fix.** None. Add this as a permanent regression test if not already covered (`tests/unit/validity/release-verifiers.test.ts` exists).
