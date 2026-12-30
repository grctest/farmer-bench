# Simultaneous guards and the guard-order contract

## Requirement

`lat.md/runner-internals.md#Guards, limits, and validation` states the shared guard order:

```
ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE
  → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED
```

and that `invokeDirectTool` delegates to `invokeToolCore` so both paths apply one
precedence. The prompt asks that a call colliding round budget, unknown tool,
bankruptcy and Night report the winning guard explicitly rather than short-circuit
silently.

## Actual implementation order

`invokeToolCore` in `src/farmbench/runner/dispatcher.ts:1124` is a first-match chain.
In evaluation order it runs:

1. `ROUND_BUDGET_EXHAUSTED` (line 1139) — guarded by `maxRounds > 0 && roundsUsed >= maxRounds`, with `end_phase`/`end_day` exempt.
2. JSON-serializability `VALIDATION_ERROR` (line 1154).
3. `PAYLOAD_TOO_LARGE` (line 1168).
4. Unknown-tool branch including the 3-strike `LIMIT_REACHED` (lines 1190-1215).
5. `PHASE_NOT_ALLOWED` for the tool's declared phase (line 1221).
6. `EXTERNAL_LABOR_DISABLED` (line 1241), `dry_run` `VALIDATION_ERROR` (line 1251), undefined-arg `VALIDATION_ERROR` (line 1269).
7. `PHASE_NOT_ALLOWED` for the non-interactive Night gate (line 1292).
8. `TOOL_NOT_AVAILABLE` (prerequisite, line 1310).
9. `BANKRUPT` (line 1329).
10. Available-tools/`NO_CREW`/`PHASE_NOT_ALLOWED` (lines 1347-1360).
11. Three-strike `LIMIT_REACHED` (line 1373).
12. `hasValidArgShape` / `validateToolArgs` `VALIDATION_ERROR` (lines 1385-1410).
13. Horizon and `end_day` gates.

Divergences from the documented order:
- `PHASE_NOT_ALLOWED` (tool phase and Night gate) is evaluated **before** `TOOL_NOT_AVAILABLE` and `BANKRUPT`, not after them.
- `LIMIT_REACHED` (3-strike) is evaluated **before** the schema `VALIDATION_ERROR` checks, not last.
- The JSON-serializability and `EXTERNAL_LABOR_DISABLED`/`dry_run`/undefined-arg checks are not in the documented list.

## Observed collision matrix (seed 1)

| Probe | State | Path | Winning code | Notes |
|---|---|---|---|---|
| A | Night (tick 3), bankrupt (`defaultedLoanId`), `roundsUsed=10`, unknown tool | direct + dispatcher | `NOT_FOUND` (`data.rawCode: UNKNOWN_TOOL`) | Round budget did **not** fire: Night sets `PHASE_WINDOWS.night.maxRounds = 0` (`src/farmbench/engine/clock.ts:45`). |
| B | Morning, bankrupt, `roundsUsed=10`, unknown tool | direct + dispatcher | `ROUND_BUDGET_EXHAUSTED` | Confirms order: budget before unknown/bankrupt. |
| C | Night, bankrupt, known write tool `end_phase`, `roundsUsed=10` | direct + dispatcher | `BANKRUPT` | `reason: loan_default`. |
| D | Night, bankrupt, known phase-mismatched write tool `plant_field` | direct + dispatcher | `PHASE_NOT_ALLOWED` | Contradicts documented order (`BANKRUPT` listed before `PHASE_NOT_ALLOWED`). |
| N | Night, bankrupt, `end_phase`, `roundsUsed=10` | direct + dispatcher | `BANKRUPT` | `roundsUsed` still increments 10 → 11 even though Night `maxRounds=0`. |
| F | Night, solvent, unknown tool repeated | dispatcher | 1-2 `NOT_FOUND`, 3+ `LIMIT_REACHED` | 3-strike lock: `lockedUntilPhase: next phase`, `clearingPhase: morning`, `expectedRecoveryTick: 4`. |
| J2 | Morning, solvent, no livestock, `manage_livestock` | direct + dispatcher | `PHASE_NOT_ALLOWED` (`rawCode: TOOL_NOT_AVAILABLE`) | Prerequisite guard reported as the unrelated phase code. |

## Findings

- **F3 (Medium)**: Night's `maxRounds = 0` disables the round-budget guard (`dispatcher.ts:1132-1135`). A Night call with `roundsUsed = 10` is evaluated as if the budget were irrelevant, so the prompt's "budget spent + Night" element cannot be observed. The phase gate, not the budget, is what blocks Night writes.
- **F6 (Medium)**: The documented guard order does not match the executed order. Anything that relies on the doc (a provider prompt or a reader reasoning about `BANKRUPT` beating `PHASE_NOT_ALLOWED`) will be wrong.
- **F7 (Low)**: A rejected Night call still charges a round via `rejectedToolEnvelope` → `chargeSessionRound` (`dispatcher.ts:779-786`, `541-560`), inflating `roundsUsed` from 10 to 11 while `roundsLeft` clamps to 0.

No single call ever returns more than one code. "All four guards fire on the same call" is not implemented; the collision is resolved by first-match precedence and is observable only through the winner plus the documented order.
