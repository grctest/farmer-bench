# Determinism and ruleset-equivalence auditor - testing-readiness record

Prompt: `prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md` (file 12 of 15).

## Scenario

- Fixed seed: `1`; audit replay identity under varied call patterns, ruleset-record variants, repeated processes/locales, and modified domain draws.
- Evidence labels: **source-verified** (read this session), **runtime-probed** (core modules executed through Node 26 type stripping - FarmBench's engine core is runtime-neutral; the full Bun engine was not run), **committed-artifact**, **historical**.

## Runtime probe (Node 26, core modules only)

Executed `src/farmbench/core/canonical.ts`, `rng.ts` and `money.ts` under `LC_ALL=C` and `LC_ALL=tr_TR.UTF-8`; both runs printed byte-identical output:

- `canonicalHash({'I':1,'i':2,'ı':3,'z':4,'ä':5})` = `a34820c9...a04b42` in both locales (key-order and locale independent).
- `uniform('1','weather',10,'morning',0)` repeated = `0.27389751860584044` (stateless reproducibility); `markets` stream = `0.9228079964838791` (stream isolation).
- `allocateMoney(100,[1,1,1])` = `[34,33,33]`, sum `100` (exact split).
- `roundHalfEvenRatio(5n,2n)` = `2` (ties-to-even).
- `compareCodeUnits('I','i') = -1`, `compareCodeUnits('i','ı') = -1` in both locales.

## Documents

| Document | Covers |
|---|---|
| [streams-and-hashing.md](streams-and-hashing.md) | stream isolation, canonical hashing, call-pattern invariance |
| [ruleset-and-season-contract.md](ruleset-and-season-contract.md) | sole ruleset, system order, season seed commitments, version pins |
| [evidence-and-gates.md](evidence-and-gates.md) | metamorphic/nightly evidence and publication gates |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

Core determinism is sound and independently probed: seed-addressed stateless draws, UTF-16 code-unit ordering, exact money allocation, and dual guards on the system set. The audit notes are bookkeeping-level: a stale version literal in the docs, locale-dependent telemetry ordering (not hashed), and the documented fact that a session-stamped state hashes differently from a raw `createRun` state.
