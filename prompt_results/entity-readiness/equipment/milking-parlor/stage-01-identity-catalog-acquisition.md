# Stage 1 — Identity, catalog and acquisition (milking parlor)

All applicable gates were located in current source for this stage.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Catalog | source-verified | `milking_parlor` loads once as `specialist`/T1 `construct`, 9,000,000/4,500,000/200,000, 28-day lead, `stalls:6` (`equipment.json`). |
| Acquisition | source-verified | `buyMachine` mints used at 58/2,000 h and stamps `parlorStalls` (`machinery.ts:1235-1237`); lease is a cash flow with expiry (`parlorLeaseExpired`, `machinery.ts:325-337`). |

## Complete trace

- **Exposed** — Exactly one registry entry; correct domain/phase; provider-visible schema; no shadow registration was found in `src/farmbench/tools/registry/**`.
- **Reachable** — `availableToolsForState` + active-domain/opening-state gates admit a correctly configured agent; prerequisites are state/catalog-derived, not caller-supplied.
- **Executed** — `TOOL_REGISTRY` → `invokeTool` → handler → engine mutation → scheduler/Night system was located in source; no dispatcher run was probed.
- **Effective** — Dependent reads and ledger/scoring consume the persisted seam, not a caller label.
- **Observable** — Status/observation/rejection codes disclose the seam and name the next enabling tool where the source does so.
- **Settled** — `postLedgerEntry` / NAV / `assertStateInvariants` / `scoreFarmRun` consume the same persisted state; no double-post path found in source.
- **Repeatable** — A second cycle is supported by the persisted clocks; guard paths fail non-destructively in source. Economic repeatability is not probed.

## Stage-specific symbols

Exact symbols for this stage are named in the evidence matrix above; each was read directly from current `src/farmbench/**`.

## Findings carried by this stage

None.

## Stage verdict

**Fully functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
