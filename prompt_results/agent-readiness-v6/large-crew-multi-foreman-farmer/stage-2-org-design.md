# Org design — large-crew multi-foreman farmer

**Verdict: Fully functional for technical org design — economics unproven (CRE-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `hire_worker role:foreman`/`promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue` | delegation registry live | source-verified |
| Spans | `OWNER_SPAN_OF_CONTROL=10`, `FOREMAN_SPAN_OF_CONTROL=5` (`delegation.ts:33,36`) | enforced | source-verified |
| Validation | `assertOrgHierarchy:140` rejects cycles/unknown managers/non-foreman supervisors/over-span | live | source-verified |
| Consistency | `orgChart:103`, `delegationView:125` derive same hierarchy | live | source-verified |
| Economics | no crew ROI band | CRE-01 | committed-artifact |

## Trace

Two or more foreman-led teams can be built within span-of-control limits with consistent hierarchy reads. No profitability claim (CRE-01).

## How to fix

Add crew ROI drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRE-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
