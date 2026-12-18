# Stage 3 — Batch processing and lot minting

**Verdict: Pass on the real loop; High caveat (PH-A1) on two guard codes.** All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed — one tool, correct phase/domain/schema | Pass | `process_harvest_lot` `crop-animal-expansion.ts:103-133`, order 142, `field_work`, `M/A/E`, keys `[action, lineId, lotId]` | source-verified |
| Reachable — installed line, raw lot, capacity, cash | Pass | `processHarvestLot` `postharvest.ts:506-603` | source-verified |
| Executed — dispatcher routes handler; guards precede mutation | Pass | handler `:112-131`; all `:509-615` guards precede inventory/ledger writes `:670-699` | source-verified |
| Effective — draws a real raw lot; trims loss; mints `-GRADED` | Pass | `lot.quantity` conversion `:553-593`, `targetKeptKg = consumedKg*(1-trim)` `:604-615`, `gradedLot` `:643-661`, inventory splice `:670-675` | source-verified |
| Caller cannot set quantity / grade / price | Pass | handler reads only `lotId`/`lineId`; quantity from capacity+lot, grade from `postharvestProduceGrade`/persisted flower quality `:649-651`, price from `lot.valueCents` `:616-619` | source-verified |
| Lot-unit correctness (no rounding up) | Pass | `kgToLotUnit` floors `bu`/bunch `:284-294`; `lotQuantityKg` `:229-262` | source-verified |
| Idempotence / no duplicate mint | Pass | collision-checked `gradedId` suffix `:630-638`; already-worked refusal `:522-535` | source-verified |
| Observable — returns graded id, premium, cost | Pass | handler result data `:124-128` | source-verified |
| Rejection codes specific/registered | **Partial** | `ALREADY_GRADED` `:534` and `INVALID_UNIT` `:555,576,606` unregistered → `HARNESS_ERROR` (**PH-A1**) | source-verified |
| Design intent | Pass | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (`:108-113`) | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `name/action: 'process_harvest_lot'`, domain `field_work`, phase `M/A/E` (`crop-animal-expansion.ts:106-111`); handler reads `stringArg(input,'lotId')` and `stringArgAny(input,'lineId')` (`:116-117`), no quantity/grade/price keys; schema `[action,lineId,lotId]`.
- **Registration & availability predicate:** single registration; admitted by `availableToolsForState` in M/A/E with no domain prerequisite; provider-visible via `providers/prompt.ts#EXPANSION_TOOL_NAMES:239`.
- **Handler:** calls `processHarvestLot(state, lotId, lineId, state.clock)` `:114-119`; on success returns `OK` with `{ costCents, premiumCents: result.revenueCents, lotId }` (`:120-129`); on failure returns the engine code with `result.data ?? {}` and unchanged state (`:130`).
- **Engine mutation:** `postharvest.ts#processHarvestLot` (`:500-732`), in order: line lookup + condition gate (`:506-511`); lot lookup + finite positive quantity (`:513-518`); already-worked check on `gradedAtYearIndex`/`gradedShelfLifeDays`/`sourceLotId`/`processedFromLotId` (`:522-535`); crop-share reservation guard with `enablingTool: 'settle_crop_share'` (`:536-547`); profile/flower/unit gates (`:548-556`); day key + `pruneProcessedDays` + capacity `remaining` (`:557-593`); `labourCents = labourMinutesPerKg * consumedKg * POSTHARVEST_LABOUR_CENTS_PER_MINUTE` with **no** `/60` (`:594-598`, WP-P01 resolved) and `energyCents` (`:599`); cash guard (`:601-603`); trim/target kept mass (`:604-615`); value/premium (`:616-626`); collision-checked graded id (`:630-638`); graded lot with persisted source truth and 7-day stamps (`:643-661`); raw remainder with reduced quantity/value or removal (`:662-669`); inventory splice (`:670-675`); ledger (`:676-699`); `processedKg` day-key update through `pruneProcessedDays` (`:713-728`).
- **Scheduler/Night caller:** none — processing is agent-invoked; the Night side only ages already-minted lots (stage 4).
- **Persisted state & invariants:** graded lot is an `InventoryLotState` with `GradedLotState` stamps (`:168-174`); `processedKg` bounded to 3 day keys within the 7-day window (`:305-332`, `invariants-extra.ts:155-163`); `sourceLotId` retained (`:660`).
- **Observation / alert:** result `{ lotId, premiumCents, costCents }`; new graded lot appears in `get_postharvest_status` graded-lot readout `:169-194` and observation `gradedLots` `observe-views.ts:5869-5897`.
- **Ledger / NAV settlement:** debit `labor`, debit `utilities`, credit `cash` for `costCents`; if `premiumCents > 0`, debit `inventory` / credit `other_income` (`:684-697`) — see PH-A3 (stage 9). Cash recomputed once from the ledger (`:709-712`). NAV sees the graded lot in `inventory` (`scoring.ts:771-775`).
- **Exact source symbol:** `postharvest.ts#processHarvestLot`, `#lotQuantityKg`, `#kgToLotUnit`, `#pruneProcessedDays`, `#postharvestProduceGrade`; `crop-quality.ts#harvestGradeForCrop`, `#publishedTestWeightBandForCrop`; `tools/tool-codes.ts#TOOL_RESULT_CODES`.
- **Evidence class:** source-verified (design intent committed-artifact).

**PH-A1 (High):** the `ALREADY_GRADED` and `INVALID_UNIT` refusals produced here are not registered codes, so `dispatcher.ts:1575-1588` converts them to `HARNESS_ERROR` and records a harness fault. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a1-high--two-process_harvest_lot-guard-codes-are-unregistered-and-become-harness_error).
