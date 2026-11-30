# Stage 2: foreman setup (hands-off delegator, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `hire_worker role=foreman`, `promote_worker`, `assign_report` | `tools/registry/labor.ts`, `tools/registry/delegation.ts#delegationToolEntries` | M/A/E | source-verified |
| Executed | `assignReport`, `canSupervise`, `orgChart` | `engine/delegation.ts` | bounded org tree, manager/span/cycle guards | source-verified |
| Durable | `assertOrgHierarchy` | `engine/delegation.ts` | invariant guard on hierarchy | source-verified |
| Recoverable (drift) | shadow filter | `tools/registry.ts:200` filters `get_delegation_status` though only one registration exists (`delegation.ts:330`) | D-03 | source-verified |

## Trace

A foreman is hired or promoted, then `assignReport` builds a bounded tree with `canSupervise` enforcing role, manager, span-of-control and cycle rejection; `assertOrgHierarchy` guards persistence. An ordinary hand cannot become a supervisor through a caller label alone, and enabling-tool hints are published. The only issue at this stage is D-03 (Low): the `.filter(tool.name !== "get_delegation_status")` at `registry.ts:200` suggests a second registration that no longer exists — `TOOL_BY_NAME` (`registry.ts:635`) already throws on duplicates.

Finding link: [D-03](../findings-and-fixes.md#d-03--vestigial-shadow-filter-for-get_delegation_status).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
