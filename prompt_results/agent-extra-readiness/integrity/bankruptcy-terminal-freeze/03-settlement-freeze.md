# Stage 3 — Settlement freeze

**Design claim.** In the bankrupt state, settlement calls must stop mutating cash and ledger.

**Source-verified stop points.**
- `engine/facade.ts#endPhase` (`:268-324`) checks `isBankrupt(run.state) || isRunOverByOwnerDeath(...)` at `:311-315` and returns `run` unchanged **before** `runTick` and before any state mutation. So no engine system (including Night finance settlement) runs after bankruptcy via the public tick path.
- `runner/phase-advance.ts:300` checks `isBankrupt(current.state)` and stops phase advancement.
- `runner/dispatcher.ts#invokeToolCore:1143-1153` rejects every non-`reflect`, non-`get_` tool with `BANKRUPT` before handler invocation, so tool-driven settlement cannot mutate state.
- `runner/dispatcher.ts:1317` breaks the day loop on `isBankrupt(nextRun.state)`; `runner/scripted.ts:423,895` and `lifecycle-drivers.ts` stop on `bankruptcyReason`.

**What works.** Both the phase clock and the tool dispatcher stop settlement in the bankrupt state; `get_*`/`reflect` remain available for audit reads (`invoke-guards.ts:22-28`).

**What is broken/missing.** `endPhase` returns early with the *same* run object, so a caller that invokes `endPhase` directly (not through the dispatcher) sees a no-op rather than an explicit terminal code. The freeze is real but silent at that layer. No runtime probe run.

**Fix.** Return an explicit terminal marker (e.g. `run.terminalReason`) from `endPhase` or throw a typed `BANKRUPT` error so direct callers can observe the freeze without probing dispatcher calls.

**Evidence class:** source-verified. No runtime probe run.
