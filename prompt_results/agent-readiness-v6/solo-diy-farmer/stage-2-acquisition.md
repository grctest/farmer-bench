# Acquisition — solo DIY farmer

**Verdict: Fully functional for technical acquisition — economics unproven (SOLO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `order_input`, `buy_machine`/`lease_machine`, `hire_contractor`/`get_contractor_market` | registries live | source-verified |
| Persona boundary | contractor predicate can be judged from current availability | documented | source-verified |
| Executed | delivery, machine condition/fuel, cash, owner operating hours | live | source-verified |
| Economics | no no-hire margin | SOLO-01 | committed-artifact |

## Trace

Input ordering, machine purchase/lease and owner installation/operating hours are live; the contractor boundary is judgeable from availability predicates. No profitability claim (SOLO-01).

## How to fix

Add no-hire seed drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
