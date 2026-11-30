# Stage 7 — Safety, food-safety and traceability

## Claim under audit

Are residue/contamination/trace holds real gates that produce specific non-destructive rejections with a recovery path?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/food-safety.ts#lotConsumptionBlock` (called `tools/registry/community.ts:1266-1269`) | source-verified | hold, residue, trace, soundness gate reused from sales |
| `engine/community.ts#neighbourSaleBlock` | source-verified | neighbour-specific sale block also applied |
| `tools/registry/community.ts:1270-1280` | source-verified | returns block code + `enablingTool`, no state mutation |
| `communityReport` (`:382-428`) | source-verified | publishes neighbour flags but no per-lot hold view in `get_community` |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `donate` product | block check before debit | unsafe lot rejected cleanly | n/a | lot intact | code + enablingTool | no standing | `community.ts:1266-1280` | source-verified |
| Observable | lot status tools | status reads | read-only | n/a | lot state | hold flags via lot tools | n/a | `food-safety.ts#lotConsumptionBlock` | source-verified |

## Verdict

**Mostly functional.** Safety gates are live, specific and non-destructive; `get_community` alone does not expose per-lot holds, but lot status tools do. Runtime not re-probed.

## Regression scenarios

Positive: a sound graded-out lot with clean trace donates. Negative: a residue-hold lot returns the block code with no inventory or standing change.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
