# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F47-1 (Low) — Published guard precedence differs from the implemented order

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/invoke-guards.ts:3-9` and `lat.md/runner-internals.md#Guards, limits, and validation` versus `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1100-1114`, `:1164-1184`, `:1186-1205`, `:1207-1217`).
- **Why:** the contract publishes `... UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`, but both phase checks run before `TOOL_NOT_AVAILABLE` and `BANKRUPT`. On a bankrupt farm at Night a known mutation tool returns `PHASE_NOT_ALLOWED`, never `BANKRUPT`.
- **Exact fix:** either reorder the guards to match the contract (move bankruptcy above the Night/phase checks) or correct the contract text in `invoke-guards.ts` and `lat.md/runner-internals.md` and pin the real order in a unit test. Prefer fixing the documentation if the current precedence is intentional (the Night message is more actionable than bankruptcy).
- **Positive regression scenario:** bankrupt + Night + valid tool returns the agreed single code, asserted identically on the dispatcher and scripted paths.
- **Negative regression scenario:** a `get_*` or `reflect` call on a bankrupt run still succeeds.

## F47-2 (Low) — The "four guards fire together" and "same code across paths" model does not match the architecture

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1008-1266`); `src/farmbench/runner/invoke-guards.ts:1-10`; `src/farmbench/engine/facade.ts#endPhase` (`:301-345`).
- **Why:** each guard returns immediately on match, so there is no simultaneous evaluation. And the shared guard core is the dispatcher (`dispatcher.ts:972`) plus the scripted agent (`scripted.ts:1411`), not the engine facade: `endPhase` returns a `FarmRun` and silently no-ops on bankruptcy (`facade.ts:337-339`) with no round-budget/unknown-tool/phase-lock codes. A test expecting one identical code from the facade and the dispatcher would test an architecture that does not exist.
- **Exact fix:** reword the test objective to "the winning code is deterministic and identical across the dispatcher and scripted tool paths for the collision state", and document the facade equivalent (silent no-op on bankruptcy). If simultaneous reporting is genuinely wanted, add a diagnostic `guardsTripped[]` array to the rejection envelope without changing which code wins.
- **Positive regression scenario:** the collision state returns exactly one code, equal on dispatcher and scripted paths.
- **Negative regression scenario:** non-collision calls are unchanged.

## F47-3 (Low) — Unknown-tool 3-strike returns `LIMIT_REACHED` before `UNKNOWN_TOOL`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1070-1098`.
- **Why:** the precedence contract lists `UNKNOWN_TOOL` without noting that the third identical unknown call reports `LIMIT_REACHED` (with `lockedUntilPhase: 'next phase'`) instead. An auditor expecting `UNKNOWN_TOOL` on every unknown call sees a different code on the third.
- **Exact fix:** annotate the precedence contract with the 3-strike transition, or return `UNKNOWN_TOOL` with lock metadata instead of a separate code.
- **Positive regression scenario:** calls 1 and 2 return `UNKNOWN_TOOL`; call 3 returns the lock code carrying `lockedUntilPhase`.
- **Negative regression scenario:** a different argument set is not locked.

## Summary

Counts: Critical 0 · High 0 · Medium 0 · Low 3. All findings source-verified; none runtime-probed.
