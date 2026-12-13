# Stage 5 - Fail-closed probe

With a null verifier result, does the gate fail closed or silently pass?

## Intended contract

`lat.md/validity.md#Independent verifiers`: "a missing verifier result fails closed" and V1, V3, V9 and V13 fail closed without verifiers. `ValidityVerifiers` documents `verifyArchive` returning null when verification could not run (`src/farmbench/validity/gates.ts:99-125`).

## What works

- **V1**: `commitmentVerified` requires a non-null recomputed hash equal to the committed hash (`gates.ts:681-687`); a null result fails.
- **V3**: `verified === null` or an undefined `verifyArchive` marks the archive failed (`gates.ts:803-811`); an empty root hash also fails.
- **V6**: a defined verifier returning null makes `verified` false (`gates.ts:865-875`).
- **V9**: `verified` requires a non-null clean recomputation (`gates.ts:946-948`).
- **V11**: a defined verifier returning null with supplied evidence makes `verified` false (`gates.ts:594-602`); if no evidence is supplied and the verifier returns null, V11 is emitted as `blocked: true` (`:450-461`).
- **V13**: a defined verifier returning null fails `verified` (`gates.ts:961-980`).
- Missing evidence sections never pass: `missing()` returns `pass: false` (`gates.ts:1000-1002`).

## What is broken or missing for an agent

1. **V6 and V11 fail open when the verifier is absent entirely.** The ternary in `gates.ts:875` and `:602` treats "no verifier" as verified. A caller that omits `verifyExploits`/`verifyNightly` can publish self-attested exploit and nightly evidence.
2. **V8 fails open on partial evidence.** A single in-band metric passes V8; a metric that is out of band is skipped by simply not being supplied (`gates.ts:906-927`).
3. **V13 executed coverage is optional at gate level.** `evaluateCoverage` only checks executed coverage when `verifyExecutedCoverage` is supplied (`gates.ts:966-980`). Production supplies it, but `evaluateValidityGates(evidence, {verifyCoverage})` would pass V13 without the engine exploit probes.
4. **Null archive root is indistinguishable from a failed run id.** `verifyArchive` returns null both for "run id unknown" and "manifest failed" (`production-verifiers.ts:100-105`); the gate fails either way, so this is safe, but the evidence text only says "failed archives".

## How to fix

- Require verifiers in the type system: change `evaluateValidityGates(evidence, verifiers: ValidityVerifiers)` with no default, and make V6/V11 use the V9 shape (`pass = clean && verified`).
- Make V8 consume the blocker registry so omissions cannot pass.
- Fold `verifyExecutedCoverage` into the mandatory V13 verifier set.

## Evidence class

Source-verified (static trace of each null path). Runtime not re-probed.
