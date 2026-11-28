# Stage 3 — Residue testing

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
Read-only safety status versus the buyer test embedded in sale; lot-stable seeded outcomes, fines, violations, buyer standing, non-destructive retry.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `run_residue_test`, `cancel_residue_test`, `get_residue_status` registered. | source-verified |
| Reachable | screen requires an existing residue-tested lot. | source-verified |
| Executed | `run_residue_test` persists result via `residueTestOutcome`. | source-verified |
| Effective | withdrawal lifts risk to 0.65, untraceable adds 0.2; fine/violation once. | source-verified — H-37-1 residual |
| Observable/recoverable | replay returns persisted result without second charge. | source-verified |
| Settled/durable | result keyed on stable `productId:lotId` in events stream. | source-verified |
| Repeatable/economical | second screen free replay; failed test non-destructive. | source-verified |

## Complete trace
- **Tool/action and schema:** `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`; `sell_product` embedded buyer test.
- **Handler:** `food-safety-residue-lab.ts` tool entries.
- **Engine mutation:** persists `residueTestResult` on the lot; posts fine + violation once.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `residueFinePosted` marker; `assertStateInvariants`.
- **Observation/alert:** `get_residue_status` read.
- **Ledger/NAV:** fee and fine post once.
- Exact symbols: src/farmbench/tools/registry/food-safety-residue-lab.ts#run_residue_test:55; src/farmbench/engine/food-safety.ts#residueTestOutcome:132 / #matchingWithdrawalActive:70.

## Positive path
Buy a screen for a clean lot; assert persisted pass and no repeated charge.

## Negative / guard path
Screen a lot with a treated source herd; assert residue fail and one fine (guard: H-37-1 species-wide fallback on raw lots without lineage).

## Findings raised in this stage
H-37-1 (High, species-wide fallback reached at sale).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
