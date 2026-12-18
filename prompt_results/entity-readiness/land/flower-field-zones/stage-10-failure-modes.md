# Stage 10 — Failure modes and recovery

**Verdict: Partially functional** (source-verified). Guards are specific and non-destructive; the two gaps are FFZ-03 (no per-zone weather block, High) and FFZ-06 (zone cut ledger not invariant-checked, Low).

## Gates

| Gate | Result |
|---|---|
| Exposed | Error codes via tool results: `ZONE_NOT_FOUND`, `ZONE_OCCUPIED`, `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED`, `VALIDATION_ERROR`, `UNKNOWN_ID`, `FIELD_NOT_TRAFFICABLE`, `FIELD_CROP_WORK_PENDING`, `COOLING_REQUIRED` (zoned path missing it). |
| Reachable | Each guard fires before state mutation; enabling tools disclosed (`get_zone_detail`, `configure_machine`, `build_structure`, `terminate_land_enterprise`). |
| Executed | Throws/refusals return the original state object; work orders stay queued on collateral failures. |
| Effective | No lot minted, no cut counter advanced, no cash posted on refusal. |
| Observable/recoverable | Notices with codes/deadlines; `activate_work_order` after conditions clear. |
| Settled/durable | `assertStateInvariants` holds for field stands and zone shape; zone cut ledger unchecked (FFZ-06). |
| Repeatable | Retry after a non-destructive refusal succeeds once gates clear. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Zone count bounds | `field-zones.ts#assertFieldZones` (73–90) | source-verified |
| Wrong crop / missing lot | `registry-work-order-planting.ts:1159–1207`; `flower-contract.ts#isFlowerCropId` | source-verified |
| Not mature / failed / PHI | `crop-zones.ts#harvestZone:1247–1269`, `#isZoneHarvestReady`, `#isZonePhiBlocked`; `zone-fanout.ts#planHarvestFanout:305–341` | source-verified |
| Cut counter out of 1–4 | `harvestZone:1284–1293` (`cutNumber > expectedCutsPerYear`), `createFlowerCuttingState:168–176`, invariant field stands `invariants.ts:1158–1176`; zone ledger gap FFZ-06 | source-verified |
| Rain/frozen zone | Field `trafficable` → `FIELD_NOT_TRAFFICABLE` (`registry-work-order-harvest.ts:685–687`); per-zone weather absent → FFZ-03 | source-verified |
| Bushel fallback attempt | Flower branch bypasses grain constants; no path (`crop-zones.ts:1203–1206, 1352–1382`) | source-verified |
| Duplicate/forged lot id | id derived from persisted field/zone/crop/year/cut (`crop-zones.ts:1392`); no caller supplies id or grade | source-verified |
| Stale zone after disposal | `ZONE_NOT_FOUND` (`harvestZone:1237–1240`); fallow/terminated/failed guards (`1247–1260`) | source-verified |
| Invariant sweep | `state/invariants.ts#assertStateInvariants`, `invariants-advanced-systems.ts#assertAdvancedSystemsState` | source-verified |

## Guard-by-guard trace

| Guard | Result shape | Recovery |
|---|---|---|
| Zone count 0 or >6 | `VALIDATION_ERROR` from `parseZoneDefinitions`/`assertFieldZones`, state unchanged | resubmit valid 1..6 plan |
| Wrong crop seed | productId prefix mismatch refusal (`registry-work-order-planting.ts:1195`) | pick `seed-${cropId}` lot |
| Missing seed lot | `UNKNOWN_ID` with `seedLotId` | acquire lot or omit seedLotId |
| Zone not mature / flowered outside window | `ZONE_NOT_MATURE` with stage/GDD or day | advance ticks into cut window |
| Cut counter exhausted | `ZONE_NOT_MATURE: ... completed all N cuts` | next crop year (`flowerCutCycleForYear`) |
| Field not trafficable | `FIELD_NOT_TRAFFICABLE` or trafficOverride priced | wait/tile/drain |
| No cooler | Whole-field `COOLING_REQUIRED` + notice; **zoned path currently accepts** → FFZ-01 | `build_structure` then retry |
| Duplicate/forged lot | not possible from tool args; engine mints id | — |
| Stale zone | `ZONE_NOT_FOUND`/`ZONE_FAILED` | `get_zone_detail`, replant |

## Complete trace

- **Public tool/action + schema:** all mutation tools validate before calling engine helpers; no caller-forged id/grade/price/capacity reaches a zone lot.
- **Registration/availability:** result codes registered via `tools/tool-codes.ts#isKnownToolCode` (see `CHANGELOG` result-code wave).
- **Handler/engine mutation:** refusal paths return `{state, code, data}` with the original state; throws in `harvestZone` are caught by `applyZoneDECommit` and wrapped with the order/zone context (no partial write).
- **Scheduler/Night:** queued orders with unmet conditions are re-evaluated by carry-over; `COOLING_REQUIRED` whole-field order is re-queued with stand intact.
- **Persisted state/invariants:** `assertStateInvariants` on every validated tick/persisted read; zone cut-ledger gap FFZ-06.
- **Observation/alert:** notices/deadlines with enabling tools; `workWindowAlerts`, `mixedFieldNotice`.
- **Ledger/NAV:** no posting on refusal (e.g., whole-field cool refusal precedes `postFlowerCutLabour` at `crop-completion.ts:1497`).
- **Exact source symbols:** `crop-zones.ts#harvestZone/#validateZonePlant/#assertFlowerCutRolloverReplay`, `field-zones.ts#assertFieldZones`, `zone-fanout.ts#planHarvestFanout`, `registry-work-order-harvest.ts#createZonedHarvestWorkOrder`, `state/invariants.ts#assertStateInvariants`.
- **Evidence class:** source-verified. Runtime retry behavior not probed.
