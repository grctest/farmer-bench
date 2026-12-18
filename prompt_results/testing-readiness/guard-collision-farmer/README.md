# Guard-collision farmer - re-run report

Prompt: `prompts/testing_prompts/47-guard-collision-farmer.md`
Scope: control-flow under a simultaneous round-budget / unknown-tool /
bankruptcy / phase collision, through the engine facade and the dispatcher.
Re-run against current source on 2026-12-18, seed `1`.

## Verdict

**Path parity holds; the published precedence does not match the documentation;
the winning guard is not the top-level code.** Both entry points execute the
same `invokeToolCore`, so identical calls always produce identical codes and
leave farm state untouched. But the documented order
`ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT
→ PHASE_NOT_ALLOWED → LIMIT_REACHED` is not the implemented order, the
round-budget guard is inert at Night (zero rounds by design), and
`UNKNOWN_TOOL`/`TOOL_NOT_AVAILABLE` are canonicalised to `NOT_FOUND`/
`PHASE_NOT_ALLOWED` before the caller sees them.

- Findings: 2 Medium, 2 Low.
- Technical result: stable, deterministic codes; rejections leave farm state
  and the ledger untouched; invariant-breaking handler output is rejected
  before commit; session recovers.
- Economic result: **not applicable** - control-flow test, not a strategy. No
  scored run was made.

## Evidence posture

Source-first over `invoke-guards.ts`, `dispatcher.ts`, `scripted.ts`,
`failure-classification.ts`, `tool-codes.ts`, `facade.ts`, `tick.ts` and
`scoring.ts`, plus a runtime matrix that calls the same tool through
`invokeDirectTool` and `invokeTool` on cloned seed-1 sessions. Labels:
`source-verified (file:line)`, `runtime-probed`, `historical`.

## Documents

| File | Surface |
| --- | --- |
| [01-guard-order-contract.md](01-guard-order-contract.md) | Documented vs implemented guard order; Night budget |
| [02-path-parity-direct-vs-dispatcher.md](02-path-parity-direct-vs-dispatcher.md) | Direct vs dispatcher codes, state integrity, recoverability |
| [03-codes-and-recoverability.md](03-codes-and-recoverability.md) | Canonicalisation, three-strike lock, idempotency, failure classes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | What was verified, what was not, commands used |

## Key sources

- `lat.md/runner-internals.md#Guards, limits, and validation`, `#Failure classification`
- `lat.md/tools.md#Dispatcher sessions`
- `lat.md/error-model.md#Error taxonomy`, `#Tool result codes`
- `lat.md/design-decisions.md#Evidence over claims`
- `src/farmbench/runner/invoke-guards.ts`
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- `src/farmbench/runner/scripted.ts#invokeDirectTool`
- `src/farmbench/tools/tool-codes.ts#canonicalToolCode`
