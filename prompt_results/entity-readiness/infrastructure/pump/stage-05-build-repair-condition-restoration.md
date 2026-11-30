# Stage 5 — Build, repair and condition restoration

**Stage verdict:** Partial
**Findings:** F-01
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Repair sets 100/clears failed | `infrastructure-assets.ts#repairInfrastructureAsset` | source-verified |
| Linked storage clear | `infrastructure-assets.ts#clearLinkedStorageFailure` | source-verified |
| Construct gain 10 + idempotency | `infrastructure-assets.ts#applyInfrastructureConstruction` | source-verified |
| Work-order precondition gap | `tools/registry-work-orders.ts 300-339 / crop-operations.ts 1216-1217` | source-verified |

## Complete trace

- **Exposed:** `repair_infrastructure_asset` accepts direct repair or completed `construct` order id
- **Reachable:** direct repair needs cash; construct path needs a real `structureId` at order creation
- **Executed:** repair posts one ledger entry; construct path lives in the repair tool but does not verify asset binding
- **Effective:** condition 100, `failed:false`, one `lastConstructWorkOrderId` stamp
- **Observable:** rejections `NO_CONSTRUCT_REMAINING` / `PRECONDITION_FAILED` / `INSUFFICIENT_CASH`
- **Settled:** cash posts once; failed job grants no free condition
- **Repeatable:** replay refused by `lastConstructWorkOrderId`

## Fix / next step

Add `construct_infrastructure` effect keyed by `assetId`; validate the order-to-asset binding in the repair tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
