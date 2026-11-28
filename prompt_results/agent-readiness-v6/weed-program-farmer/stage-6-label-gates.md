# Stage 6 — Label gates

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`spray_field`, `activate_work_order`, harvest/re-entry; crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor override consequences, non-destructive recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | spray tools registered once; aliases admitted. | source-verified |
| Reachable | booking + activation gates. | source-verified |
| Executed | `applySprayLabelChecks` blocks; overrides priced. | source-verified |
| Effective | label state gates harvest/re-entry. | source-verified |
| Observable/recoverable | specific blocking reasons; recovery path. | source-verified |
| Settled/durable | one settlement; invariants hold. | source-verified |
| Repeatable/economical | rejection non-destructive. | source-verified |

## Complete trace
- **Tool/action and schema:** `spray_field`, `activate_work_order`, harvest/re-entry reads.
- **Handler:** `work-order-label-checks.ts#applySprayLabelChecks`; `engine/application-constraints.ts#checkApplicationLabel`.
- **Engine mutation:** label state on work order/effect.
- **Scheduler/Night caller:** spray completion.
- **Persisted state/invariants:** REI/PHI computed from clock.
- **Observation/alert:** label notices.
- **Ledger/NAV:** override consequence priced once.
- Exact symbols: src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks; src/farmbench/engine/application-constraints.ts#checkApplicationLabel / #reiOverrideConsequence.

## Positive path
Spray inside all label windows; assert clean completion and safe harvest after PHI.

## Negative / guard path
Override REI; assert worker-injury consequence and no state corruption.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
