# Stage 3 — Book value

**Question.** Is `resaleValueCents` a live state field the sale debits, or display-only? **Verdict: LIVE FIELD.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `resaleValueCents` is declared on machine state (`src/farmbench/engine/machinery.ts:380`; persisted in `src/farmbench/engine/state/land-state.ts:39`) and rewritten by `withRecomputedResale` (`machinery.ts:453-466`) and `applyStructureConditionWrite` for fixed assets (`:433-445`).
- `[SV]` Scoring sums `machine.resaleValueCents` into the machinery NAV bucket (`src/farmbench/engine/scoring.ts:549-552`), so it is not display-only.
- `[SV]` `sell_machine` computes `bookValueCents = machineBookValueCents(machine, equipment ledger balance)` (`registry/machinery.ts:1546-1549`; helper at `machinery.ts:1524-1539`) and credits `equipment` at `:1562-1570` before removing the machine.

No defect. This refutes the "display-only book value" suspicion.
