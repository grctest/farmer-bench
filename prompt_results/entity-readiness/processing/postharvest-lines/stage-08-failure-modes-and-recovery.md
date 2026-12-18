# Stage 8 — Failure modes and recovery

**Verdict: Partial** (PH-A1 High, PH-A2 High, PH-A4 Medium, PH-A7 Low). All rows `[source-verified]` unless marked `[committed-artifact]`.

## Guard / rejection matrix

| Scenario | Code from `processHarvestLot` (or outlet) | Registered in `tool-codes.ts`? | Source | Notes |
|---|---|---|---|---|
| Unknown line id or line condition ≤ 0 | `UNKNOWN_ID` | Yes (alias → `NOT_FOUND`, `:64`) | `postharvest.ts:506-511` | condition branch unreachable (PH-A4) |
| Unknown lot id | `UNKNOWN_ID` | Yes | `postharvest.ts:513-515` | structured `data` not attached here |
| Non-finite / zero raw quantity | `INVALID_QUANTITY` | Yes (`:510`) | `:516-518` | — |
| Already graded / processed lot (duplicate batch) | `ALREADY_GRADED` | **No** → `HARNESS_ERROR` | `:522-535` | **PH-A1** |
| Crop-share reserved lot | `PRECONDITION_FAILED` + `enablingTool: settle_crop_share` | Yes (canonical `:26`) | `:536-547` | `settle_crop_share` is a real tool (`leases.ts:1586`) |
| Non-ornamental lot at florist bench | `NON_ORNAMENTAL_LOT` | Yes (`:643`) | `:549-552` | — |
| Unconvertible unit | `INVALID_UNIT` | **No** → `HARNESS_ERROR` | `:553-556,575-577,605-606` | **PH-A1** |
| Daily capacity exhausted | `CAPACITY_EXCEEDED` | Yes (`:170`) | `:578-593` | — |
| Insufficient cash for labour/energy | `INSUFFICIENT_FUNDS` | Yes (alias → `INSUFFICIENT_CASH`, `:67`) | `:601-603` | — |
| Unknown/unpublished line kind | `UNKNOWN_PRODUCT` | Yes (`:443`) | `:372-373,548` | handler guard `crop-animal-expansion.ts:85-87` |
| Eight-line record cap | `RECORD_CAP_EXCEEDED` | Yes (`:530`) | `:378-379` | structurally unreachable — PH-A7 |
| Stale / spoiled graded lot at sale or intake | `EXPIRED_PRODUCT` | Yes (`:224`) | `value-added-processing.ts:527-545`, outlet gates (stage 5) | names `dispose_expired_finished_good` |
| Graded lot in treatment withdrawal | `WITHDRAWAL_ACTIVE` | Yes (`:548`) | `gradedLotSaleGate:495-510` | names `get_food_safety_status` |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` | Yes (`:388`) | `markets.ts:208-211`, `market-channels.ts` | — |
| Duplicate disposal | `PRECONDITION_FAILED` / `UNKNOWN_ID` | Yes | `disposeExpiredGradedLot:815,851` | once-keyed ledger prevents double post |
| Decommission a live line's structure | `enablingTool: 'decommission_postharvest_line'` | **No such tool registered** | `structures.ts:85-91` | **PH-A2** |

## Evidence matrix (recovery gates)

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Rejections specific and non-destructive | **Partial** | state unchanged on every failure path (`:506-615` return before writes); but two codes become `HARNESS_ERROR` (PH-A1) | source-verified |
| Retry/recovery paths work | **Partial** | `settle_crop_share`, `dispose_expired_finished_good`, `get_food_safety_status` are real tools; `decommission_postharvest_line` is not (PH-A2) | source-verified |
| Guard paths fail safely (no mint) | Pass | all guards precede `inventory`/`ledger`; failed build/process return original `state` | source-verified |
| Hidden state / caller-forged values | Partial | caller cannot forge grade/price/qty; `conditionPct` is dead hidden state (PH-A4) | source-verified |
| Design intent | Pass | `lat.md/error-model.md` (`[committed-artifact]`), `lat.md/crop-operations.md:110` | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `process_harvest_lot` `[action,lineId,lotId]`, `build_postharvest_line` `[action,kind,lineKind]`, `get_postharvest_status` `[action]`, `dispose_expired_finished_good` `[action,lotId,lot_id]`; recovery tools named by refusals: `settle_crop_share` (`leases.ts:1586`), `dispose_expired_finished_good` (`value-added-processing.ts:309`), `get_food_safety_status` (registered elsewhere), `sell_direct`/`sell_product`.
- **Registration & availability predicate:** `dispatcher.ts#invokeTool` invokes the single registered handler; `isKnownToolCode(result.code)` gate at `:1575` is where PH-A1 bites.
- **Handler:** all failure branches return `{ state, code, data }` with the original state object, so no cash/lot/ledger mutation occurs on rejection (`crop-animal-expansion.ts:89-100,120-131`, `postharvest.ts:506-615`).
- **Engine mutation:** none on failure; `disposeExpiredGradedLot` is the only destructive recovery and is once-keyed (`:824-850`).
- **Scheduler/Night caller:** not involved in guard paths; Night re-checks grade expiry before fills (`market-system.ts:1539`).
- **Persisted state & invariants:** no partial writes; `postLedgerEntry` is called only after every guard; `pruneProcessedDays` keeps the bounded map.
- **Observation / alert:** enabling tools are in structured `data` for crop share (`:544`), expiry (`value-added-processing.ts:538`), withdrawal (`:543`), and sale outlet refusals; but the decommission enabling tool is phantom (PH-A2).
- **Ledger / NAV settlement:** nothing posts on a rejected build/process; disposal posts once; no money mint found.
- **Exact source symbol:** `postharvest.ts#processHarvestLot`, `#buildPostharvestLine`, `#disposeExpiredGradedLot`; `tools/tool-codes.ts#TOOL_RESULT_CODES`, `#isKnownToolCode`; `runner/dispatcher.ts:1575-1588`; `tools/registry/structures.ts#structureInUse`.
- **Evidence class:** source-verified (design intent committed-artifact).

**Top fixes here:** [PH-A1](findings-and-fixes.md#ph-a1-high--two-process_harvest_lot-guard-codes-are-unregistered-and-become-harness_error), [PH-A2](findings-and-fixes.md#ph-a2-high--the-decommission_postharvest_line-recovery-tool-named-by-the-structure-sale-guard-does-not-exist), [PH-A4](findings-and-fixes.md#ph-a4-medium--postharvestlinestateconditionpct-is-dead-state-the-condition-gate-can-never-fire), [PH-A7](findings-and-fixes.md#ph-a7-low--the-eight-line-record-cap-is-structurally-unreachable).
