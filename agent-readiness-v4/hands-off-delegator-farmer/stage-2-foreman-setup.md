# Stage 2 — Foreman setup (hands-off delegation, v4)

Foreman creation and the org chart are unchanged from v3 and remain fully reachable.

**Works.** `hire_worker` accepts role `foreman` and `promote_worker` (`src/farmbench/tools/registry/labor.ts:384-430`) reaches the same state; `delegation.ts#orgChart`/`#assertOrgHierarchy` enforce spans/cycles and `get_org_chart`/`get_delegation_status` report them. The v2 CF-2/CF-8 fixes remain in place.

**Related finding.** HD-4: when `set_autonomy_policy` rejects an already-employed non-foreman, it returns `enablingTool: 'hire_worker'` (`src/farmbench/tools/registry/labor-performance.ts:94-96`) instead of `promote_worker`, sending the agent to the wrong enabling action.
