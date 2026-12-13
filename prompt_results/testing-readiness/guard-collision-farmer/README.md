# Guard-collision farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; guard logic is seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: no dispatcher run, no model provider, no test chain; all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A control-flow test: trip several guards at once (round budget, unknown tool, bankruptcy, phase lock) through both the direct engine path and the dispatcher. A stable, identical winning code across paths is a successful outcome; path-dependent behaviour is a finding.

## Overall verdict

**Partially functional.** Every guard is enforced, deterministic, and runs before any handler mutation, so a rejected call cannot half-apply state. Two structural gaps: the published guard-precedence contract does not match the implemented order, and the "direct engine path" (facade/tick) has no guard codes at all - the shared guard core is the dispatcher and scripted-tool entry points, not the engine facade. The four guards also short-circuit by design, so they cannot all "fire" on one call.

## Technical vs economic result

- **Technical:** `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1008`) is shared by the dispatcher (`:972`) and scripted runs (`src/farmbench/runner/scripted.ts:1411`). The facade path (`src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick`) applies bankruptcy and phase advancement without tool-level guard codes.
- **Economic:** not applicable; no NAV or ledger path is exercised beyond the rejection invariant.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Guard precedence | [stage-guard-precedence.md](stage-guard-precedence.md) | Contract mismatch (F47-1) |
| Path parity | [stage-path-parity.md](stage-path-parity.md) | Structural asymmetry (F47-2) |
| Mutation integrity | [stage-mutation-integrity.md](stage-mutation-integrity.md) | Functional |
| Recoverability | [stage-recoverability.md](stage-recoverability.md) | Functional (F47-3 note) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 0 Medium, 3 Low. Evidence and queries are in [verification.md](verification.md).
