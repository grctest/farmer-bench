# Paid-consultation farmer - fresh audit

Lens: consultation fee, delivery latency, confidence scope and per-specialist
cap all hold.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior is marked
**not re-probed** (batch rules). Persona: an AI agent on a fixed seed that
requests each specialist, checks the fee debit, waits the promised nights,
checks confidence scope and hits the cap.

Target: `prompt_results/agent-extra-readiness/information/paid-consultation-farmer/`

## Verdict

The four guarantees are enforced in code: the fee posts a real ledger entry,
the reply resolves only on or after the arrival day, suggestions come from a
closed vocabulary scoped to the specialist's topic, and both tool paths share
one capped booking function. Remaining issues are metadata/robustness: status
counters are lifetime while the cap is per year, record ids can collide after a
cancel, the reliability draw is seed-recomputable, and the 24-record total cap
is never pruned.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | works |
| 3 Fee debit | [03-fee-debit.md](03-fee-debit.md) | works |
| 4 Latency | [04-latency.md](04-latency.md) | works |
| 5 Confidence scope | [05-confidence-scope.md](05-confidence-scope.md) | works |
| 6 Suggestion vocabulary | [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md) | works |
| 7 Per-specialist cap | [07-per-specialist-cap.md](07-per-specialist-cap.md) | works - counters misleading |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Engine: `src/farmbench/engine/consultation.ts`
- Tools: `src/farmbench/tools/registry/consultation.ts`
- Night settlement: `src/farmbench/engine/finance-system.ts:196`
- Observation alerts: `src/farmbench/engine/observe-views.ts:4410`
- Design doc: `lat.md/information-programs.md#Professional consultations`
