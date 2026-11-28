# Stage 10 — Resale, auction and NAV value (grain truck + trailer)

All applicable gates were located in current source for this stage.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Resale basis | source-verified | `resaleValueAtCondition` (`:400-412`) and `realisticResaleValueCents` (`:477-492`) price from persisted condition/hours; leased kit is zero-equity. |
| Auction | source-verified | `auctionRealisedGrossCents` (`:1560-1616`) applies 4%/yr depreciation to a 0.4 floor and ±10% noise; `auctionSettlement` (`:1711-1730`) nets 3% + 15,000¢ transport. |
| Tools | source-verified | `list`/`settle`/`relist_machine_auction` (`machinery-auction.ts:28,114,369`) are exposed once; buyer cannot supply a price. |
| Defect | source-verified | `auction-fee` is a prompt-wording divergence only; the design doc at `lat.md/machinery-labor.md:61` matches source. |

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

- **auction-fee** (Low) — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence). Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Fully functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
