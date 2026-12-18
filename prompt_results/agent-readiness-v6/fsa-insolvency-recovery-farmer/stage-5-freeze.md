# Stage 5 — Freeze

**Question:** After the terminal condition, does every tool return a bankruptcy code and
no further mutation occur?

## Evidence matrix

| Gate | Status | Evidence (class) | Exact symbol |
|---|---|---|---|
| Exposed | PASS | source-verified | freeze is dispatcher-level; `BANKRUPT` is a registered result code (`tools/tool-codes.ts:74`) |
| Reachable | PASS | source-verified | `bankruptcyReason(session.run.state) !== null` triggers the guard (`dispatcher.ts:1285`) |
| Executed | PASS | source-verified | mutating calls rejected with `BANKRUPT` before handler invocation (1286–1295) |
| Effective | PASS | source-verified | guard uses `isTerminatedCallBlocked(tool)` from resolved tool flags, not caller name spoofing |
| Observable & recoverable | PASS | source-verified | rejection envelope carries `{ reason: terminalReason }`; read-only tools and `reflect` remain callable by design |
| Settled & durable | N/A (freeze is a guard) | — | — |
| Repeatable & economical | PASS | source-verified | blocked calls are not retried into mutation; `idempotencyKey` caches refusals (`dispatcher.ts:950`) |

**Stage verdict:** **Fully functional** at its documented meaning (mutating tools frozen;
read-only/`get_`/`reflect` remain available for audit and closeout). This is documented
behavior — **not** a "no tool succeeds at all" rule, and not a finding.

## Complete trace

- **Public tool / action (guard, not a tool):** the freeze is invoked on every
  `invokeTool` / `invokeToolCore` call through `src/farmbench/runner/dispatcher.ts`.
- **Registration & availability predicate:** ordered guard chain documented in
  `src/farmbench/runner/invoke-guards.ts:3–7`:
  `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE →
  BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`. The `BANKRUPT` guard at
  `dispatcher.ts:1285–1295` runs **before** `PHASE_NOT_ALLOWED`, `LIMIT_REACHED`, shape
  validation and handler invocation (cf. 1297–1369).
- **Handler:** none — the call is short-circuited into `rejectedToolEnvelope(session,
  'BANKRUPT', { reason: terminalReason }, { chargeRound: countRound })`, with the raw
  `callId` remembered (`rememberRawCallId`).
- **Engine mutation:** none on a blocked call. `invokeToolInternal` witnesses a
  pre-call hash when a call leaves state untouched so a refusal proves
  "state before = after" (`dispatcher.ts:968–971`).
- **Scheduler / Night caller:** no scheduler needed; the guard reads the same
  `bankruptcyReason(state)` that Night's `covenantsNight` made true. Also applied to the
  available-tool list at `dispatcher.ts:1723–1724` (`.filter((tool) =>
  !isTerminatedCallBlocked(tool))`) so a bankrupt run offers only safe tools.
- **Persisted state & invariants:** predicate is `isTerminatedCallBlocked(tool)` from
  `invoke-guards.ts:17–24`: `reflect` → allowed; explicit `readOnly:false` → blocked;
  otherwise allowed only if `readOnly:true` or name starts with `get_`. `get_insolvency_status`
  is `readOnly:true` and `get_` prefixed, so it stays readable after termination — by
  design (`lat.md/runner-internals.md` guard contract).
- **Observation / alert:** the rejection envelope's `reason` is the exact
  `bankruptcyReason` (`loan_default | payment_failure_cascade | insolvent |
  persistent_negative_cash`). Read-only status observation remains available.
- **Ledger / NAV settlement:** no mutation; no posting on a frozen call.
- **Exact source symbols:** `dispatcher.ts#invokeTool` (944), `#invokeToolInternal` (973),
  `#invokeToolCore` (1084), `BANKRUPT` guard (1285), terminated-filter (1723);
  `invoke-guards.ts#isTerminatedCallBlocked` (17); `tool-codes.ts:74`;
  `scoring.ts#bankruptcyReason` (1788).
- **Evidence class:** source-verified; runtime **not re-probed** (no dispatcher probe
  authorized).

## Scope note

The prompt's phrasing "every tool after the terminal condition returns a bankruptcy code"
is narrowed by current documented behavior: `reflect`, `readOnly:true` tools and `get_`
tools intentionally remain callable so audits and closeout keep working. This is stated in
`invoke-guards.ts:10–15` and is consistent with "Observable and recoverable" in the prompt
(readout must remain disclosed). It is treated as documented behavior, not a finding. The
mutating tools that this strategy would use after bankruptcy (`borrow_operating_line`,
`request_emergency_micro`, `repay_term_loan`, etc.) are non-`get_`, non-`readOnly:true`
and are therefore blocked with `BANKRUPT` — so no post-terminal economic mutation occurs.
