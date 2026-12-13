# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; guard logic is seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher run, scripted run, model provider or test chain. Evidence is source + committed artifacts only.

## What was verified

- `invokeToolCore` is the shared guard core (`src/farmbench/runner/dispatcher.ts:1008`), called by the dispatcher (`:972`) and the scripted agent (`src/farmbench/runner/scripted.ts:1411`).
- The implemented guard order is budget, args, payload, unknown tool, declared phase, labor gate, validation, Night phase, prerequisite, bankruptcy, session availability, failure lock (`dispatcher.ts:1017-1266`).
- `invoke-guards.ts:3-9` publishes a different order (`TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED`).
- `rejectedToolEnvelope` charges a round but writes no farm state (`dispatcher.ts:743-753`).
- The third identical unknown call returns `LIMIT_REACHED` with `lockedUntilPhase` (`:1070-1088`).
- `endPhase` returns the run unchanged when bankrupt and otherwise ticks (`src/farmbench/engine/facade.ts:301-345`); `bankruptcyReason` is the single bankruptcy authority (`src/farmbench/engine/scoring.ts:1817-1834`).
- `canonicalToolCode` maps legacy aliases to the canonical set (`src/farmbench/tools/tool-codes.ts:900-905`), and `classifyFailure` classifies without guessing (`src/farmbench/runner/failure-classification.ts:57-80`).

## What was not verified

- No collision state was executed; the winning code is inferred from the ordered returns.
- No invariant sweep was executed after a rejected call; the no-write claim is read from the guard branches.
- No provider run, so session round charge and lock clearing were not measured.

## Queries used (rg/grep equivalents)

- `invokeToolCore|PHASE_NOT_ALLOWED|BANKRUPT|TOOL_NOT_AVAILABLE|UNKNOWN_TOOL|LIMIT_REACHED` in `src/farmbench/runner/dispatcher.ts`.
- `ROUND_BUDGET_EXHAUSTED|TOOL_NOT_AVAILABLE|BANKRUPT|PHASE_NOT_ALLOWED` in `src/farmbench/runner/invoke-guards.ts`.
- `bankruptcyReason|isBankrupt` in `src/farmbench/engine/scoring.ts`.
- `canonicalToolCode|isKnownToolCode` in `src/farmbench/tools/tool-codes.ts`.
- `classifyFailure` in `src/farmbench/runner/failure-classification.ts`.
- `endPhase|runTick` in `src/farmbench/engine/facade.ts` and `src/farmbench/engine/tick.ts`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Guards share one core for dispatcher and scripted paths | source-verified | `src/farmbench/runner/dispatcher.ts:972`, `src/farmbench/runner/scripted.ts:1411` |
| Published precedence differs from code | source-verified | `src/farmbench/runner/invoke-guards.ts:3-9`; `src/farmbench/runner/dispatcher.ts:1100-1217` |
| Rejections do not write farm state | source-verified | `src/farmbench/runner/dispatcher.ts:743-753` |
| Facade path has no guard codes | source-verified | `src/farmbench/engine/facade.ts:301-345` |
| Third unknown call is locked | source-verified | `src/farmbench/runner/dispatcher.ts:1070-1088` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none; historical none.
