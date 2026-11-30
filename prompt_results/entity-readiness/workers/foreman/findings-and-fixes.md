# Findings and fixes — Foreman (renewed analysis, 2026-11-30 current-source trace)

Scope: only Foreman. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 2 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### FOR-04 — Medium — Medium — Medium — OPEN — durability not runtime-probed

**Current source:** policy/span/performance state persists in `workerSeams` (`worker-performance.ts:191-229`, `delegation.ts`), but no fixed-seed 365-day run was executed. Source determinism is not runtime proof.
**Fix:** add a fixed-seed regression snapshotting seams across `runTick` and the year boundary; do not claim durability from a source-only audit.
**Positive regression:** policy/span/performance survives the next tick and year rollover in a committed snapshot.
**Negative regression:** a missing policy yields `FOREMAN_NOT_AUTHORISED` rather than silent approval.

### FOR-02 — Low — Low — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation

**Current source:** `FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign` (`delegation.ts:428-443`) are consumed by `assign_task` (`tools/registry/labor.ts:1164`), while `foremanCanAssignOrder` for spray/harvest (`:446-455`) is consumed by `delegateWorkOrder` (`:622`) and `operatorQualifiedForOperation` (`scheduler/index.ts:309`). Both gates are live; only the prompt's attribution is wrong.
**Fix:** correct the prompt wording to "allowlist at tool layer, blocklist at scheduler and delegation".
**Positive regression:** an allowed chore kind assigns under a foreman.
**Negative regression:** spray/harvest delegation returns `FOREMAN_NOT_AUTHORISED`.

### FOR-03 — Low — Low — Low — OPEN — `rollInjury` is private

**Current source:** `rollInjury` is module-private at `labor-system.ts:184` with a live caller near `:941`; the prompt cites it as a public symbol.
**Fix:** cite the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helper deliberately.
**Positive regression:** a seeded injury sets `WorkerState.injury` and `workerAvailable` drops the foreman.
**Negative regression:** a safe draw applies no injury.

### FOR-05 — Low — Low — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (called `:767,1261`); the prompt cites it as a symbol to verify for fatigue/night persistence.
**Fix:** cite `createLaborSystem` (`labor-system.ts:719`) or export the helper deliberately.
**Positive regression:** a symbol lookup for the Night pass resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| FOR-01 | a failed critical review was owner-only override | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:39`) is consulted at `delegation.ts:281`, so a high-scoring foreman can override a failed critical review instead of owner-only | source-verified |
| Per-role wage bands / overtime / Night recovery | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), overtime multiplier in `assign_task`, `orderHours=0` at Night (`labor-system.ts:876-878`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| FOR-02 | Low | OPEN — Low — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation |
| FOR-03 | Low | OPEN — Low — Low — OPEN — `rollInjury` is private |
| FOR-04 | Medium | OPEN — Medium — Medium — OPEN — durability not runtime-probed |
| FOR-05 | Low | OPEN — Low — Low — OPEN — private Night helper cited as public symbol |
| FOR-01 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

