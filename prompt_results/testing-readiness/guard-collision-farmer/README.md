# Testing prompt: The guard-collision farmer

Audit report for `prompts/testing_prompts/47-guard-collision-farmer.md`. Re-derived from the current tree on 2026-12-29 with source inspection and fixed-seed (`--seed 1`) runtime probes through both `invokeDirectTool` and `invokeTool`. No live model provider was invoked.

## Current verdict (post-implementation, 2026-12-31)

**Pass — all audit findings are implemented and enforced.**

| Check | Result | Evidence |
|---|---|---|
| 1. Simultaneous guards | Pass: first-match precedence is the implemented contract, and the winning guard is reported explicitly. Night's zero-budget window is documented; the night gate blocks writes. | probe A, regression test |
| 2. Path parity | Pass: direct and dispatcher paths return the same code for the Night collision and the budget-exhausted rejection. | probe A/K, regression test |
| 3. No half-applied mutation | Pass: rejected calls on both paths leave state hash, ledger and score unchanged; the dispatcher no longer auto-closes a budget-exhausted phase after a rejected call. | probe K/M, regression test |
| 4. Specific code | Pass: `UNKNOWN_TOOL` and `TOOL_NOT_AVAILABLE` survive the envelope as the primary `code` (no generic `NOT_FOUND`/`PHASE_NOT_ALLOWED` aliasing). | probe A/J2, `zz-todo-v3-contracts` + `dispatcher-tool-matrix` tests |
| 5. Session recoverability | Pass: valid reads still succeed after rejection; solvent budget-exhausted session recovers via `end_phase`. | probe E |
| 6. Guard-order contract | Pass: `lat.md/runner-internals.md` and `invoke-guards.ts` now document the executed first-match order. | probe C/D, regression test |

All findings F1–F8 are closed as implemented and verified. No finding is blocked.
The audit-time verdict and evidence below are preserved unchanged as historical
records of the pre-fix tree.

## Implementation status (2026-12-31)

**Pass — contract gaps closed.** All eight findings (F1–F8) are implemented and
verified. Boundary guard codes are returned verbatim (`UNKNOWN_TOOL`,
`TOOL_NOT_AVAILABLE`), a rejected budget-exhausted call no longer advances the
phase on the dispatcher path, the first-match guard order and Night budget
semantics are documented as implemented, and the bankrupt `endPhase` no-op is
documented. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status)
for per-finding evidence.

## Audit verdict (2026-12-29, pre-fix)

**Fail — contract gaps.** The collision is deterministic and state-safe, and the two execution paths agree on the *code* for the crafted collision, but three contract items fail:

1. **Guard name is lost.** `envelope()` runs every code through `canonicalToolCode()`, so `UNKNOWN_TOOL` is reported as the generic `NOT_FOUND` and `TOOL_NOT_AVAILABLE` as `PHASE_NOT_ALLOWED`. The specific guard survives only as `data.rawCode`. This breaks the prompt requirement "the result must name the guard, not a generic `NOT_FOUND`" and breaks two existing unit tests.
2. **Rejection can mutate state on the dispatcher path only.** When a solvent phase is already at its round budget (`roundsUsed = maxRounds`), a rejected call returns `ROUND_BUDGET_EXHAUSTED` from both paths, but `invokeTool` then calls `closePhaseAtRoundLimit()`, which advances the clock and runs a full tick (state hash changes, `roundsUsed` resets to 0). `invokeDirectTool` does not. This breaks both "no half-applied mutation" and "path parity".
3. **The four guards cannot all fire.** `invokeToolCore` is a first-match chain: exactly one code is returned. Worse, the Night phase sets `maxRounds = 0`, and the round-budget test is `maxRounds > 0 && ...`, so the name "round budget" guard is structurally disabled in the requested Night collision. The observed winner is the unknown-tool guard.

Also recorded: the actual guard order in the code differs from the order documented in `lat.md/runner-internals.md#Guards, limits, and validation` (e.g. `PHASE_NOT_ALLOWED` runs before `BANKRUPT`).

- Technical support: all 6 prompt anchors and all cited source/lat paths resolve; 12 fixed-seed probes executed.
- Economic result: no scoring rule touched. In the bankruptcy collision the terminal score was identical before and after the rejected call (`outcome: bankrupt`, terminal NAV `17,398,468` cents, identical score JSON).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| 1. Simultaneous guards | Only the first applicable guard reports; Night disables the round-budget guard (`maxRounds = 0`). Winner in Night = unknown-tool guard. | `doc-verified`, `source-verified`, `runtime-probed` |
| 2. Path parity | Code parity holds for the Night collision; divergence found for solvent budget-exhausted rejection (dispatcher advances phase). | `source-verified`, `runtime-probed` |
| 3. No half-applied mutation | Collision leaves state hash, ledger and score untouched on both paths. Divergence: dispatcher auto-closes a budget-exhausted solvent phase on a *rejected* call. | `source-verified`, `runtime-probed` |
| 4. Specific code | **Fail**: `UNKNOWN_TOOL -> NOT_FOUND`, `TOOL_NOT_AVAILABLE -> PHASE_NOT_ALLOWED`; guard name only in `data.rawCode`. | `source-verified`, `runtime-probed` |
| 5. Session recoverability | Pass: a valid call (`get_fields`) succeeds after rejection; `end_phase` resets budget in the solvent case. Post-bankruptcy only reads remain available, by design. | `runtime-probed` |
| 6. Guard-order contract | **Fail**: actual order differs from documented order. | `doc-verified`, `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md)
- [01-guard-order-contract.md](01-guard-order-contract.md)
- [02-path-parity-direct-vs-dispatcher.md](02-path-parity-direct-vs-dispatcher.md)
- [03-codes-and-recoverability.md](03-codes-and-recoverability.md)
- [04-collision-matrix-and-state-effects.md](04-collision-matrix-and-state-effects.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `doc-verified` (requirement read in `lat.md`/`README.md`), `source-verified` (named implementation inspected), `runtime-probed` (fixed-seed script executed and output observed), `unverified`.
- Probes: four fixed-seed Bun scripts under `/tmp` (see [verification.md](verification.md) for exact commands/results). All used `createRun({ seed: 1 })`.
- No `src/`, test, catalog, config, or `lat.md/` files were modified.
- Observed test regressions from the code, not caused by this audit: `tests/unit/zz-todo-v3-contracts.test.ts` (`UNKNOWN_TOOL` vs `NOT_FOUND`) and `tests/unit/runner/dispatcher-tool-matrix.test.ts` (two code assertions plus a pre-existing round-budget work-order assertion).
