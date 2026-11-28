# Stage 1 — Identity, catalog and acquisition (irrigation pivot)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Catalog | source-verified | `irrigation_pivot` loads once as `irrigation`/T2, 28-day lead, `irrigate_run`/`winterise_irrigation`, 12,000,000¢; `used_price_cents` and `lease_cents_per_month` are null (`equipment.json`). |
| Acquisition | source-verified | `buyMachine` and `equipmentLeadTimeDays` (`machinery.ts:525-542`) enforce the 28-day lead; `tools/registry/machinery.ts:1265-1276` stamps the 100 L irrigation tank. |
| Unavailable paths | source-verified | No used/lease price exists, so `buy_machine` used and `lease_machine` have no row to price — the constraint is the absence of catalog data, not a `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` rejection code in the buy handler. |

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

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
