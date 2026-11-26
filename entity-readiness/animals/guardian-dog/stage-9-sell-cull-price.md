# Stage 9 — When to sell, cull and price by grade: not applicable

There is no legitimate sale price for a guardian dog; sale attempts are rejected with specific codes and no receivable is created. The only dog-adjacent cash flow is the separate 60,000¢ `guardian_dog` predator-control installation, which is a pure cost with no effect — not a money mint but a materially misleading money sink.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | No graded sale tool for dogs; `manage_predation action=install controlId=guardian_dog` is advertised. | [S] |
| Reachable | `installPredatorControl` requires a registered predation seam and cash ≥ 60,000¢. | [S] |
| Executed | Handler posts 60,000¢ to `repairs`/`cash` and appends a control record. | [S] |
| Effective | `predationRisk` **filters out** `guardian_dog` controls (`:298-300`), so the 60,000¢ purchase has zero effect on risk. | [S] |
| Observable + recoverable | `UNKNOWN_PRODUCT`, `PERMIT_REQUIRED`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` specific; no rollback needed on rejection. | [S] |
| Settled + durable | Cost posts once; control record bounded at 8. No receivable for a dog. | [S] |
| Repeatable + economical | Economically negative: 40,000¢ buy + 60,000¢ install + 800¢/walk with zero protected-herd benefit. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_predation {action:'install', herdId, controlId:'guardian_dog', permit?}`; description lists `guardian_dog`. Provider schema omits `controlId`/`permit` (GD-05).
- **Registration / availability predicate.** `predationToolEntries` at `registry/predation.ts:22`; no state predicate; available in M/A/E.
- **Handler.** `installPredatorControl` (`predation.ts:365-413`): profile lookup `:377-380`, permit `:381-383`, cap `:384-386`, cash `:387-389`, ledger `pay(...)` `:398-404`, control append `:405-411`.
- **Engine mutation.** Control `{id, controlId:'guardian_dog', conditionPct:100}` appended to `herd.predation.controls`; `PREDATOR_CONTROLS.guardian_dog.costCents = 60_000`, `efficacy = 0.55` (`:80-85`).
- **Scheduler / Night caller.** `advancePredationNight` (`labor-system.ts:600`) calls `predationRisk`, which excludes these controls from the efficacy product.
- **Persisted state + invariants.** `assertPredationState` validates control id in `PREDATOR_CONTROL_IDS` (`invariants-livestock.ts:171-177,199-210`); it does not validate that a paid control affects risk.
- **Observation / alert.** `predationRiskView` reports `guardianWalkEfficacyPct` and would list the control with efficacy from `guardianWalkReduction`, not from its own profile — masking the 60,000¢ no-op.
- **Ledger / NAV settlement.** `repairs` debit / `cash` credit 60,000¢; no `receivables` row.
- **Exact source symbols.** `predation.ts:67-98,264-315,365-413,333-362`; `registry/predation.ts:22-145`; `invariants-livestock.ts:171-177`; `registry-livestock-sales.ts:299-311`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-04 (60,000¢ control is a no-op money sink), GD-05 (schema omits `controlId`), GD-09 (price drift 40,000 vs 60,000). See `findings-and-fixes.md`.
