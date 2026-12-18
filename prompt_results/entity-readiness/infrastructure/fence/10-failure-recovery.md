# Stage 10 — Failure modes and recovery

**Stage verdict: Fully functional** (guard paths fail safely and do not mint state; the re-failure notice caveat is carried under stages 3/8).

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**.

## Enumerated failure modes

| Failure mode | Rejection / disclosure | Specific? | Non-destructive / actionable path |
|---|---|---|---|
| Overdue inspection | Night `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: 'inspect_infrastructure_asset'`; `get_infrastructure_status` sets `enablingTool` when `overdueDays > 0` | Yes — code + asset id + tool | No state minted; `inspect_infrastructure_asset` is the path (`infrastructure-assets.ts:3208–3219`, `infrastructure.ts:432–437`) |
| Failed asset | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_FENCE`, both with `failedAssetIds` and `repair_infrastructure_asset` | Yes | Failure is a stamped state; cash or construct repair clears it (`infrastructure-assets.ts:3291–3317`) |
| Blocked grazing/pasture | `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset` | Yes | Gate is read-only; repair clears `failed` (`housing.ts:589–596`) |
| Lost storage capacity | Not applicable to a fence — barn/storage gates read barns/bins/silos/coolers, not fence (`barnCapacityLossHead` at `infrastructure-assets.ts:1172`, `failedStorageSpoilageFactor` at `:1203`). Out of scope by design. | n/a | n/a |
| Raised spoilage | Not applicable to a fence — `FAILED_BIN_SPOILAGE_STEP = 0.25` applies to linked bin/silo/cooler (`market-system.ts:631`). Out of scope by design. | n/a | n/a |
| Storm damage at cap | `STRUCTURE_STORM_DAMAGE` names counts/write-down and enabling tools; damage capped at 40 (storm) / 15+10 (flood) | Yes | `repair_infrastructure_asset` / `protect_flood_assets` (`infrastructure-assets.ts:1438`, `:1942`) |
| Lien-blocked sale | Not applicable to a fence — structure sales use `lienSaleGuard` on `sell_structure` (`tool-plumbing.md`); an infrastructure asset has no direct sale tool. Out of scope. | n/a | n/a |
| Insufficient cash on repair | `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'`, required cents | Yes | State unchanged (`infrastructure.ts:384–393`) |
| Unbound / failed construct work order | `PRECONDITION_FAILED` with reason and `start_work_order` hint; no `lastConstructWorkOrderId` written | Yes | State unchanged; create/complete a bound `construct_infrastructure` order (`infrastructure.ts:316–344`) |
| NO_REPAIR_NEEDED / NO_CONSTRUCT_REMAINING | Specific codes; `repairInfrastructureAsset` returns identical state when healthy, `applyInfrastructureConstruction` returns `applied:false` on duplicate work order | Yes | No cash or condition minted (`infrastructure-assets.ts:1014`, `:1083–1094`) |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — each rejection has a registered code and enabling tool | source-verified | `tool-codes.ts`, `registry.ts#providerVisibleTools` |
| Reachable | PASS — failure states reachable from inspection, Night, storm, flood | source-verified | stages 2, 3, 7 |
| Executed | PASS — handlers return early with unchanged state on guard failure | source-verified | `infrastructure.ts:313–411` |
| Effective | PASS — no rejected path mutates cash, condition or `failed` | source-verified | `repairInfrastructureAsset` guards |
| Observable / recoverable | PASS — every applicable mode names the next tool | source-verified | table above |
| Settled / durable | PASS — once-keyed theft and repair postings; no double charge | source-verified | `postOnceKeyedLedgerEntry` |
| Repeatable / economical | PASS technically; economics not re-probed | source-verified | — |

**Cross-cutting caveat:** after a construct repair, the stale `lastFailureNoticeYearIndex` can suppress a same-year re-failure notice (FN-CONSTRUCT-NOTICE-STAMP). State recovery still works; only the ambient notice is missing. See [findings-and-fixes.md](findings-and-fixes.md).

**Finding links:** none owned by this stage.
