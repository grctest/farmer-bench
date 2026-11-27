# Findings and fixes — guard-collision farmer

Severity-ranked, source-verified findings for the control-flow lens. The only material defect is guard-precedence divergence between the two execution paths; every other guard behaves as documented. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical

None. Rejected calls cannot half-apply state or ledger mutations.

---

## High

### GC-1 — Direct and dispatcher paths report different winning codes for the same four-way guard collision
- **Evidence:** `src/farmbench/runner/invoke-guards.ts:10-17` publishes two different precedence tables — direct: `UNKNOWN_TOOL → BANKRUPT → reflection → PHASE_NOT_ALLOWED → ROUND_BUDGET_EXHAUSTED`; dispatcher: `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`. The dispatcher's first branch is `dispatcher.ts:930`; unknown-tool is `:992` and bankrupt `:1147`. With budget spent + unknown tool + bankrupt + night phase, the dispatcher reports `ROUND_BUDGET_EXHAUSTED` while the direct path reports `UNKNOWN_TOOL`. The file comment at `:6-8` explicitly defers unification, and [[lat.md/runner-internals.md#Guards, limits, and validation]] repeats that "guard *order* is deliberately different on the two paths."
- **Where:** `src/farmbench/runner/invoke-guards.ts:10-18`; `src/farmbench/runner/dispatcher.ts:915-1150`; `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (opt-in, so both codes reach the wire).
- **Proposed fix:** extract one `evaluateInvokeGuards(session, name, args)` that returns the winning code from a single ordered list, and call it from both `invokeDirectTool` and `invokeToolCore`; keep dispatcher-only guards (payload/limit/idempotency) as explicit additional entries in the shared list. Add a regression that constructs the four-way collision and asserts identical `code`, `ok:false`, unchanged state hash and identical classification on both paths. `needs runtime confirmation` for a live dual-path run.

---

## Medium

### GC-2 — "All four guards fire on one call" is not the implemented semantics
- **Evidence:** both paths return on the first failing guard (`dispatcher.ts:930,959,978,992,1003,1128,1147`; `invoke-guards.ts:10-17`). There is no aggregate rejection payload listing all tripped guards.
- **Where:** same as GC-1; `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` has no multi-guard code.
- **Proposed fix:** choose one contract and document it: either add a `rejectedGuards: string[]` field to the failure envelope listing every tripped guard (without changing the winning `code`), or amend the testing prompt to require deterministic first-failure semantics. Do not change the winning code alone, since that would alter agent-visible behavior without a parity fix.

---

## Low

### GC-3 — `assertStateInvariants` was cited for post-collision validation but the collision returns before any state change
- **Evidence:** `src/farmbench/engine/state/invariants.ts:104` `assertStateInvariants` runs on ticks/validation boundaries; `dispatcher.ts:915+` rejects before a handler runs, so the collision itself never reaches the invariant hub. The invariant still guards the unchanged state on the next validated boundary (`facade.ts:303-309`).
- **Proposed fix:** clarify in [[lat.md/runner-internals.md#Guards, limits, and validation]] that invariants are a post-tick safety net rather than a guard-collision participant. Evidence note only.

---

## What held (regression-safe behavior)

- Every named guard has a specific registered code: `ROUND_BUDGET_EXHAUSTED`, `PAYLOAD_TOO_LARGE`, `LIMIT_REACHED`, `UNKNOWN_TOOL`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`, `PHASE_NOT_ALLOWED` (`dispatcher.ts` branches; `tool-codes.ts` canonical set).
- Rejections occur before handlers, and `invokeBatch` rolls back state and transcript on failure (`tools.md#Dispatcher sessions`; `session-snapshot.ts#restoreSessionMutable`).
- Limits are explicit and bounded: 64 KiB args, 12 calls/round, 256-char call ids, 512 KiB result cap (`limits.ts:10,13,16,22`).
- `classifyFailure` has a fixed seven-class precedence and keeps harness faults distinct (`failure-classification.ts:37-55`); `requireToolResultCode` throws on unregistered codes.
- `isTerminatedCallBlocked` keeps `reflect` and `get_*` available after termination (`invoke-guards.ts:27-28`); the three-strike lock clears at the next phase.
- `bankruptcyReason` (`scoring.ts:767`) is the single authoritative failure reason behind `BANKRUPT`.
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
