# Foundation and org hierarchy

The tool path rejects invalid reports, but the invariant still heals bad manager ids before checking them.

- **S** `src/farmbench/engine/delegation.ts#managerFor` (`:73`) substitutes the owner for self/unknown/non-supervisor managers; `#assertOrgHierarchy` (`:140`) builds `orgChart` from the healed ids and rejects duplicate owner, self-manager, unknown manager, non-supervisor and over-span. The span check now uses `spanFor(state, node.managerId)` (`:157–160`) — the earlier "wrong operand" claim is **STALE**.
- **S** the mutation tool `assignReport` validates the raw manager id and returns `MANAGER_NOT_FOREMAN`/`SPAN_EXCEEDED` before writing state, so ordinary agent use cannot create these forms.
- **R** no injected-org probe was executed in this pass; the healing behaviour is source-verified only and is recorded as finding IP-3 (Medium): validate raw `workerSeams[*].managerId` before `managerFor` sanitises it, keeping `managerFor` as a read fallback.
- **S** `lat.md/machinery-labor.md` documents the org hierarchy; `lat.md/invariants.md#Foundation and extra` expects the state gate to catch it.

Verdict: tool-side guards hold; direct-state injection can still be silently repaired rather than rejected.
