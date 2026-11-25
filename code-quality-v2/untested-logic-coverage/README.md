# Untested-logic coverage audit — v2

Analysis-only (read-only) code-quality audit of `/workspace/farmer-bench`, focus `untested-logic-coverage`. No repository source, test, config, `lat.md/`, README, CONTRIBUTING, plan, generated file, or cache was intentionally edited. Every proposed change is **text only** in [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| File | Purpose |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol, concrete before/after, evidence, and proposed `@lat:` backlinks. In-scope findings are separated from out-of-scope blockers. |
| [step-1-locate-gaps.md](step-1-locate-gaps.md) | Step 3.1 of the prompt: locate untested branches via focused `bun test --coverage`, zero-reference greps, and source reads. |
| [step-2-pick-suite.md](step-2-pick-suite.md) | Step 3.2: choose unit / property / integration suite for each gap. |
| [step-3-write-the-test.md](step-3-write-the-test.md) | Step 3.3: concrete proposed test bodies with seeds, exact assertions, error codes, and backlinks (not applied). |
| [step-4-add-type-guards.md](step-4-add-type-guards.md) | Step 3.4: proposed `expect-type` contracts per test file. |
| [step-5-keep-determinism.md](step-5-keep-determinism.md) | Step 3.5: fixed-seed policy, unseeded-property drift, and repeatability evidence. |
| [step-6-validation.md](step-6-validation.md) | Step 3.6: commands run, exit codes, and current gate status. |
| [validation-evidence.md](validation-evidence.md) | Consolidated raw command output quoted as evidence. |

## Headline result

Prior audit findings were largely landed (core errors, persisted parsers, provider taxonomy + injected clock, fallback scopes, registry arg readers, result-code predicates, RNG coordinate validation, and the bounded prefix-cache regression are all now 100% covered in their focused modules). Fresh source-verified analysis still found **7 in-scope gaps** (1 High, 3 Medium-High/Medium, 2 Medium/Low, 1 Low/accepted-plus) and **2 out-of-scope validation blockers** (red `lat check`; full-suite timeout plus one reproducible test failure).

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and the proposed implementations.
