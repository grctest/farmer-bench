# Stage 10 — Failure modes and recovery

**Verdict: Functional for the enumerated guards; no flower-specific cost/price rejection codes.**

## Evidence matrix

| Forced guard | Code / path | Behavior | Class |
|---|---|---|---|
| Caller-supplied price | `markets.ts#IGNORED_SALE_PRICE_ARGS:118-130`, `market-channels.ts` price alias handling | Price echoed, not applied | S |
| Wrong-crop bushel revenue | `market-sale-paths.ts#bushelOnlyLotBlock:43-64`, `assertBushelOnlyLot:79-89` | `NON_BUSHEL_LOT`, no cash | S |
| Labour with no hours | work-order binding in `scheduler/index.ts#maybeActivateCropWorkOrder` (CA `tool-domains.md#Work-order tools`) | Proposal stays queued with `activate_work_order`; no free labour | S/CA |
| Waived cooler/packaging cost | no flower-specific cost posting exists (FBE-04), so this guard is untestable today | FBE-04 | S |
| Cull sold as grade a | `flower-contract.ts#FLOWER_GRADES`, `market-channels.ts` grade gate | Rejected at grade gate | S |
| Demand exceeded | `market-channels.ts:712-724` | `CAPACITY_EXCEEDED` with remaining headroom | S |
| Double sale | ledger + inventory decrement on success; invariant hub | Second sale sees no lot | S |
| Lien-blocked sale | `market-channels.ts:593` | `SALE_REQUIRES_LIEN_RELEASE` | S |
| Stale asset in NAV | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, condition basis | Condition-derived; no flower asset kind (FBE-05) | S |

## Complete trace

- **Registry / availability**: domain rejection codes registered in `tools/tool-codes.ts` — `NON_BUSHEL_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `CAPACITY_EXCEEDED`.
- **Handler / rollback**: all rejection paths early-return unchanged state; no partial posting.
- **Night caller**: quality decay still applies to unsold held lots, so unsold bunches incur real loss rather than minting cash.
- **Observation / recovery**: grade/capacity errors include `reason`/`remaining`/`enablingTool`.
- **Evidence class**: S/CA; no runtime probe.
