# Stage 2 — Best and worst conditions and donation assignment

## Claim under audit

Does the donation path read lot quality and the neighbour record before accepting, accepting sound unsellable produce and rejecting spoiled/contaminated or traceability-lost lots?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts:1228-1265` (product branch) | source-verified | resolves lot by id, validates quantity, checks remaining intake |
| `engine/food-safety.ts#lotConsumptionBlock` (called at `community.ts:1266-1269`) | source-verified | hold/residue/trace/soundness gate; also used by `neighbourSaleBlock` |
| `engine/community.ts#counterpartyKindForNeighbour:100-106` | source-verified | eligibility from catalog kind, not caller label |
| `tools/registry/community.ts:1338-1366` (cash branch) | source-verified | no lot read; cash is accepted on funds alone (FB-02) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | `donate {lotId,productId,quantity}` | safety gate in product branch | `safetyBlock` → specific rejection or inventory debit | n/a | receipt + intake persisted | `enablingTool` in rejection | +8 standing on success | `community.ts:1266-1280` | source-verified |
| Effective | unsafe lot | `lotConsumptionBlock` | rejected with block code, no mutation | n/a | lot unchanged | block code returned | no standing | `food-safety.ts#lotConsumptionBlock` | source-verified |
| Boundary | cash gift | funds-only branch | charity debit + standing, no intake accounting | n/a | receipt persisted with 0 units | — | standing up to +12 | `community.ts:1338-1366` | source-verified (gap) |

## Verdict

**Mostly functional.** Product-path quality gates are real and non-destructive; the cash branch lacks the capacity gate (FB-02). Runtime not re-probed.

## Regression scenarios

Positive: a graded-out but sound lot with clean trace is donated and grants +8. Negative: a residue-hold lot returns a specific block code with no inventory/standing change; a cash gift beyond cap must return `INTAKE_CAPACITY_EXCEEDED` after FB-02.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
