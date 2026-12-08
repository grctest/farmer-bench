# Findings and fixes

Ranked by severity. All findings source-verified.

## F47-1 (Medium -> Low) - documented guard precedence differs from code

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  (`:1089-1103`, `:1153-1173`, `:1175-1194`, `:1196-1206`) vs
  `src/farmbench/runner/invoke-guards.ts:3-9` and
  `lat.md/runner-internals.md:29`.
- **Why:** docs claim `BANKRUPT -> PHASE_NOT_ALLOWED`, but both phase checks run
  before the bankruptcy check. On a bankrupt farm at Night, a known mutation
  tool returns `PHASE_NOT_ALLOWED`, never `BANKRUPT`. Likewise
  `TOOL_NOT_AVAILABLE` runs after the phase checks, not before.
- **Exact fix:** either reorder the guards in `invokeToolCore` to match the
  documented contract (move the bankruptcy check above the Night/phase checks),
  or correct the contract text in `invoke-guards.ts` and
  `lat.md/runner-internals.md` and pin the real order in a unit test. Prefer
  fixing the documentation if the current precedence is intentional (Night
  message is more actionable than bankruptcy).
- **Positive regression:** bankrupt + Night + valid tool returns the agreed
  single code, asserted identically on direct and dispatcher paths.
- **Negative regression:** a get/reflect call on a bankrupt run still succeeds.
- **Re-grade reason:** the mismatch is a documentation/contract defect only.
  Every guard is enforced and the winning code is deterministic; no state,
  ledger or agent outcome changes. Under the severity rubric this is
  "localized schema/doc drift" (Low), not a partial mechanic (Medium).
- **Re-verified:** `dispatcher.ts:1089-1103` (declared phase) and
  `:1153-1173` (Night) both precede `:1175-1194` (prerequisite) and
  `:1196-1206` (bankruptcy); `invoke-guards.ts:5-6` still publishes the opposite
  order (source-verified).

## F47-2 (Low) - "all four guards fire on one call" is not the implemented model

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- **Why:** each guard returns immediately on match; there is no evaluation that
  collects all four. The test objective's "all four guards must fire on the same
  call, not one short-circuiting silently" describes something the code
  deliberately does not do. The observable success criterion is instead a
  single, stable winning code.
- **Exact fix:** reword the test objective to "the winning code is deterministic
  and identical across paths for the collision state", or add a diagnostic
  `guardsTripped[]` array to the rejection envelope if simultaneous reporting is
  genuinely wanted.
- **Positive regression:** collision state returns exactly one code, equal on
  both paths.
- **Negative regression:** non-collision calls are unchanged.
- **Re-verified:** every guard branch in `invokeToolCore` returns a
  `ToolEnvelope` before the next check (source-verified).

## F47-3 (Low) - unknown-tool 3-strike returns `LIMIT_REACHED` before `UNKNOWN_TOOL`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1059-1087`.
- **Why:** the guard-order contract lists `UNKNOWN_TOOL` without noting that the
  third identical unknown call reports `LIMIT_REACHED` instead. An auditor
  expecting `UNKNOWN_TOOL` on every unknown call sees a different code on the
  third. This is documented in `lat.md/tools.md:23` but not in the precedence
  list.
- **Exact fix:** annotate the precedence contract with the 3-strike transition,
  or return `UNKNOWN_TOOL` with `lockedUntilPhase` metadata instead of a
  separate code.
- **Positive regression:** calls 1 and 2 return `UNKNOWN_TOOL`; call 3 returns a
  lock code carrying `lockedUntilPhase`.
- **Negative regression:** a different argument set is not locked.
- **Re-verified:** `dispatcher.ts:1060-1077` returns `LIMIT_REACHED` with
  `lockedUntilPhase: 'next phase'` when `current >= 2` (source-verified).

## Enhancement pass summary

- Re-verified against current source (routes through `invokeToolCore` at
  `dispatcher.ts:997`, shared by `scripted.ts:1370`): F47-1, F47-2, F47-3.
- Dispositions: F47-1 **corrected** (Medium -> Low, doc-only contract
  mismatch); F47-2 **confirmed**; F47-3 **confirmed**.
- Invalidated: 0. New findings: 0. No fix collides with another report: the
  preferred fixes touch only `invoke-guards.ts`/`lat.md/runner-internals.md`
  contract text or add a diagnostic field; they do not change guard predicates
  shared with the direct path.
- Counts: confirmed 2 / corrected 1 / invalidated 0 / new 0.
- Runtime not re-probed: no collision state was executed; all claims remain
  source-verified.
