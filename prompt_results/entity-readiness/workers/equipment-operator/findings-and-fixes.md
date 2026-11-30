# Findings and fixes — Equipment operator (renewed analysis, 2026-11-30 current-source trace)

Scope: only Equipment operator. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### OPE-01 — Low — Low — Low — OPEN — stale wage-band numbers in prompt

**Current source:** `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`) resolves the `operator` role string to the catalog `machinery` band (1800–3200¢/hr, `catalog/data/labour/labour.json:5-8`). `hire_worker` validates against that band with `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:431-469`). The prompt's 1500¢ floor is the `field` band; 1500¢ for an operator is rejected. The catalog-key/role-string mismatch the prompt asks to flag **is handled** by `ROLE_WAGE_BAND`.
**Fix:** correct prompt/docs to 1800–3200¢ for `operator` and cite `ROLE_WAGE_BAND` as resolver.
**Positive regression:** operator hire at 1800¢ accepted, 3200¢ is the ceiling.
**Negative regression:** 1500¢ or 3300¢ returns `WAGE_OUT_OF_BAND` with unchanged state.

### OPE-04 — Low — Low — Low — OPEN — cold-start/calibration citation drift

**Current source:** `scheduler/index.ts` has no cold-start/overdue-calibration gate. Live gates exist in `machinery-system.ts` (`coldStartFailureRisk` at `:320,1727`, `calibrationOverdue` at `:810,1002,1259`, loss effects `:401-423,1102`), in `machinery.ts:1307`, and now also `scheduler/machine-capability.ts:235`. The mechanic exists; only the prompt's attribution to `scheduler/index.ts` is wrong.
**Fix:** cite `machinery-system.ts` / `scheduler/machine-capability.ts` symbols, or remove the `scheduler/index.ts` claim.
**Positive regression:** a calibrated machine binds and runs without the overdue-calibration penalty.
**Negative regression:** overdue calibration or cold start raises the published risk/penalty with a specific code.

### OPE-05 — Low — Low — Low — OPEN — private Night/injury helpers cited as public symbols

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (callers `:767,1261`) and `rollInjury` is private at `:184`; the prompt cites both as public symbols.
**Fix:** cite `createLaborSystem` (`labor-system.ts:719`) or export the helpers deliberately.
**Positive regression:** a symbol lookup for the Night pass/injury roll resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| OPE-02/OPE-03 (cert gate / overtime flag) | previously reported | `hire_worker` description requires earned certs and `assign_task` passes the real overtime flag/multiplier; cold-start/trafficability are shared pre-bind gates in `scheduler/machine-capability.ts`; `COLD_WEAR_MULTIPLIER`/`COLD_START_UPSET_PCT` (`machinery.ts`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| OPE-01 | Low | OPEN — Low — Low — OPEN — stale wage-band numbers in prompt |
| OPE-04 | Low | OPEN — Low — Low — OPEN — cold-start/calibration citation drift |
| OPE-05 | Low | OPEN — Low — Low — OPEN — private Night/injury helpers cited as public symbols |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

