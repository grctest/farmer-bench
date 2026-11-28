# Stage 2 — Treatment discipline

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`manage_livestock action=treat`: product/species rules, dose/route, vet script, per-head vs whole-herd, minimum/overdose withdrawal, persistent treatment ids.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | treat action present once in husbandry registry group. | source-verified |
| Reachable | requires a live herd and product. | source-verified |
| Executed | `treatLivestock` → `recordTreatment` writes the clock. | source-verified |
| Effective | `withdrawalTicksRemaining` gates later sale. | source-verified |
| Observable/recoverable | validation codes specific. | source-verified |
| Settled/durable | treatment persists with integer ticks. | source-verified |
| Repeatable/economical | overdose extends withdrawal; second treatment works. | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_livestock action=treat`.
- **Handler:** `registry-livestock-husbandry.ts#treatLivestock`.
- **Engine mutation:** `livestock-health.ts#recordTreatment` appends a treatment.
- **Scheduler/Night caller:** withdrawal clock consumed at sale and Night checks.
- **Persisted state/invariants:** integer `withdrawalTicks`.
- **Observation/alert:** herd status projects countdown.
- **Ledger/NAV:** treatment cost posted once.
- Exact symbols: src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock; src/farmbench/engine/livestock-health.ts#recordTreatment / #withdrawalTicksRemaining / #checkLivestockSaleAllowed.

## Positive path
Treat one head with a valid product; assert persisted withdrawal and id.

## Negative / guard path
Treat with an invalid dose/route; assert rejection with no treatment written.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
