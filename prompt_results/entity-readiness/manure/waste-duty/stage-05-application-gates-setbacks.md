# Stage 5 - Application gates and setbacks

## Verdict: fully functional (shared)

Setbacks and winter gates are the manure-application authority; the waste-duty
entity does not gate application. The only waste-side interaction is that an
uncontained spill or unsafe forage can affect consumption, which is handled by
the food-safety gate rather than by setbacks.

## Evidence matrix

| Gate | Surface | Waste link | Source | Evidence |
| --- | --- | --- | --- | --- |
| Effective | `manureSetbackCheck` | none direct | `manure-application.ts:646-703` | source-verified |
| Effective | `manureWinterSpreadAssessment` | none direct | `manure-application.ts:205-281` | source-verified |
| Effective | unsafe forage | waste disposal gate | `waste-system.ts:934-1001` | source-verified |

## Trace

- Application setbacks are covered by the stockpile audit.
- Unsafe forage is refused by the shared consumption gate and its disposal is
  charged once per lot per crop year (`chargeUnsafeForageDisposalOnce`), which is
  a live waste path.
