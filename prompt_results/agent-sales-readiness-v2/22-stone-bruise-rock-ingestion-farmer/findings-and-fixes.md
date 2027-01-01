# Findings and fixes

Severity-ranked defects for the stone-bruise / rock-ingestion lens, re-derived on 2026-12-29 from
the current tree. Every finding cites either a live-caller chain (`source-verified`) or a
fixed-seed `--seed 1` dispatcher probe (`runtime-probed`, see
[probes/probe-stone-bruise-season.ts](probes/probe-stone-bruise-season.ts)).

## F1 — HIGH — Rock-ingestion downtime is lost when the harvest order completes

- **Where**:
  - `src/farmbench/engine/crop-completion-harvest.ts:1150`
    (`applyHarvestDowntime(state.machinery.machines, order.machineId, …)` inside `applyHarvestCompletion`).
  - `src/farmbench/engine/crop-zone-commit.ts:1004` (same call inside `settleZonedRockIngestion`).
  - Helper: `src/farmbench/engine/harvest.ts#applyHarvestDowntime` (562–590) returns the fleet
    unchanged when `machineId === null`.
- **Live chain**: `harvest_field` → scheduler completes the order → the completed
  `WorkOrderState` has `machineId: null` and `lastMachineId: "row_crop_tractor_150"`
  (probe output, every arm) → `applyHarvestDowntime(..., null, ...)` no-ops.
- **Probe** (seed 1, `STONY`, zoned): after the harvest the tractor has no `outOfService` and no
  `readyTick`; `start_work_order { operation: "till", machine_id: "row_crop_tractor_150" }`
  returned `OK / proposed`. Whole-field `STONY_WHOLEFIELD` is identical even though the lot's
  `harvestReport.rockIngestionDowntimeDays` is `2`.
  Counter-evidence: the `PICKED` arm (order still active with `machineId` set) did set
  `outOfService: true, readyTick: 769`, proving the helper works and the bug is the
  null-at-completion ordering.
- **Fix**: use the retained binding — `order.lastMachineId ?? order.machineId` — in both calls
  (or thread the in-flight `progressed.machineId` from the scheduler completion hook). Then add a
  regression test: stony harvest → `machine.outOfService === true`, `readyTick === tick + 8`,
  and `activate_work_order` refused with `MACHINE_OUT_OF_SERVICE` until the tick passes.

## F2 — HIGH — Zoned rock ingestion double-bills the repair (2 × 25,000c)

- **Where**: `src/farmbench/engine/crop-zone-commit.ts#settleZonedRockIngestion` (995–1080) is
  called from the per-zone harvest loop (`applyZoneDECommit`, ~1699). Each zone re-posts
  `outcome.damageCostCents` (25,000c) to `repairs`/`cash`.
- **Probe** (seed 1, `STONY`, two-zone field): two ledger postings
  `POST-000010` and `POST-000011`, both `"Rock ingestion repair (WO-002) F-001"` with
  `repairs` debit 25,000 / `cash` credit 25,000. `STONY_WHOLEFIELD` posts exactly one.
- **Impact**: a two-zone field pays 50,000c for a single rock strike, contradicting
  `ROCK_INGESTION_DAMAGE_CENTS = 25_000`.
- **Fix**: post the rock bill and downtime once per work order, not per zone — move the call out
  of the per-zone loop in `applyZoneDECommit` (after the zone loop, on the final `next` state) or
  guard it with a persisted `rockSettled` flag / work-order once key.

## F3 — HIGH — Zoned harvest never applies the stone price factor

- **Where**: `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (450–457) computes
  `stoneDockage` and passes it to `buildZoneHarvestLot`
  (`src/farmbench/engine/crop-zones.ts:1482-1485`) which docks **quantity** only. Unlike the
  whole-field path (`crop-completion-harvest.ts:1001`, `soilGradingQualityFactor`), the zoned path
  never calls `soilGradingQualityFactor` / `stoneQualityFactor`.
- **Probe** (seed 1): zoned STONY and CLEAN both quote 917 cwt with the same per-cwt value;
  whole-field STONY quotes 824 vs CLEAN 936 (0.88× price drag). So on the live default (zoned
  field) the published `stoneQualityFactor` price leg is dead.
- **Fix**: compute `soilGradingQualityFactor({ …, stoneLoad: stoneLoadForZone, cropId })` in
  `settleZonedHarvest` and multiply it into `valueFactor`, mirroring
  `crop-completion-harvest.ts:1001-1020`.

## F4 — MEDIUM — Stone observation is wrong on zoned fields (ceiling, risk, alert, order gate)

- **Where**:
  - `src/farmbench/engine/observe-views.ts:5321` — `const cropId = field.cropStand?.cropId;`
    (undefined on zoned fields) → `stoneCeilingByCrop(undefined)` returns the default 1 and
    `stoneBruiseRiskPct(load, undefined)` uses 1.0× sensitivity.
  - `src/farmbench/engine/observe-alerts.ts:1831` — `stoneCeilingByCrop(stand.cropId)` with the
    whole-field stand → the `crop:stone_load` alert never fires for a zoned crop.
  - `src/farmbench/tools/registry-work-orders.ts:979` — the `stone_pick` gate reads
    `field.cropStand?.cropId`; on a zoned potato field with load 1 it would read ceiling 1 and
    refuse a pass potato needs (ceiling 0).
- **Probe** (seed 1): observation returns `stoneCeiling: 1`, `stoneBruiseRiskPct: 8`,
  `stoneAlerts: []` for a zoned potato field with `stoneLoad: 2`; settlement actually applies
  potato's 1.5× (12%) dockage.
- **Fix**: add a `resolveStoneCropId(field)` helper (first zone `cropStand.cropId`, else
  `field.cropStand?.cropId`) and use it in all three places.

## F5 — MEDIUM — No public way to engage a rock trap

- **Where**: `src/farmbench/engine/harvest.ts#rockIngestionOutcome` reads
  `trapEngaged` from `effectData.rockTrapEngaged` / `machine.rockTrap?.engaged`
  (`crop-completion-harvest.ts:1138-1144`, `crop-zone-commit.ts:459-465`) and
  `RockTrapState` exists on `MachineState` (`state/land-state.ts:78`), but **no tool writes it**:
  `rg "rockTrap" src/farmbench/tools` → 0 writers; `configure_machine` has no trap parameter;
  `rockTrapEngaged` is not in `tools/input-schema-fallbacks.json`; no seed-1 opening machine
  carries `rockTrap`.
- **Impact**: the trap mitigation the mechanic is named after cannot be executed by an agent;
  only `stone_pick` and a `CONTRACTOR` combine remain.
- **Fix**: expose a `rockTrapEngaged` (or `engageRockTrap`) action on
  `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts`) that stamps
  `machine.rockTrap = { engaged: true, … }`, and/or seed a factory trap on combine catalog rows
  in `src/farmbench/catalog/equipment.ts`.

## F6 — MEDIUM — Unsigned root-crop spot sale is classified as a harness fault

- **Where**: `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` returns
  `NO_CONTRACT`; `NO_CONTRACT` is not in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, so
  the dispatcher wraps it: `rejectedToolEnvelope(..., 'HARNESS_ERROR',
  'tool sell_spot returned unregistered result code NO_CONTRACT', harness: true)`.
- **Probe** (seed 1, potato lot with no contract): `sell_spot` →
  `HARNESS_ERROR {"harness": true, "message": "tool sell_spot returned unregistered result code NO_CONTRACT"}`.
  After `sign_marketing_contract` the same call succeeded (`OK`, cash +4,215,887c).
- **Fix**: register `NO_CONTRACT` in `DOMAIN_REJECTION_CODES` and return
  `enablingTool: 'sign_marketing_contract'` (it already names `sign_forward_contract` in the
  spot quote's refusal block — align the two names).

## F7 — MEDIUM — Whole-field path docks the same stone load twice

- **Where**: `crop-completion-harvest.ts:1512` multiplies quantity by `(1 - stoneDockage)`, and
  `crop-completion-harvest.ts:1001` also folds `stoneQualityFactor` (same `stoneDockage` ×
  sensitivity) into the value factor.
- **Probe** (seed 1, whole-field potato, stone load 2): quantity ×0.88 and price ×0.88
  (824 vs 936 cwt) → 0.7746 of clean value, vs the published 0.04/load × 1.5 = 12% dockage.
  The zoned path applies only one of them (F3).
- **Fix**: choose one place for the stone dock at settlement. Either drop the
  `(1 - stoneDockage)` quantity factor in `crop-completion-harvest.ts:1512` (matching the zoned
  quantity dock) or zero the `stoneLoad` input to `soilGradingQualityFactor` when quantity is
  already docked. Then make the zoned and whole-field paths agree.

## F8 — MEDIUM — Zoned lots omit `harvestReport.stoneLoad` and `rockIngestionDowntimeDays`

- **Where**: `crop-zone-commit.ts` stamps `stoneDockage` (1501–1503) but never `stoneLoad`, and
  never `rockIngestionDowntimeDays`; the whole-field path stamps both
  (`crop-completion-harvest.ts:1568` and `1620-1621`).
- **Probe** (seed 1): zoned lot `harvestReport.stoneLoad` is `undefined`,
  `rockIngestionDowntimeDays` is `null`; `get_spot_quote` therefore returns null stone fields
  (`observe-views.ts:1692-1706` short-circuits on `harvestStoneLoad === undefined`).
- **Fix**: stamp `stoneLoad: field.stoneLoad` and
  `rockIngestionDowntimeDays: settlement.rockOutcome.downtimeDays` in the zoned lot's
  `harvestReport` build (`crop-zone-commit.ts`, near line 1501).

## F9 — MEDIUM — `get_field_status` publishes only the raw `stoneLoad`

- **Where**: `src/farmbench/tools/registry/observability.ts:673` emits `stoneLoad` plus a
  fruit-only note; no ceiling, bruise risk, strike odds or after-pick projection.
- **Impact**: the primary field read cannot be used to plan the pick pass; the enriched block
  lives only in observation (and is wrong for zoned fields per F4).
- **Fix**: add the `observe-views.ts:5324-5340` stone block to the field-status field row.

## F10 — LOW — The T2/T3 machinery gate has no reachable operator certification path without a hire

- **Where**: `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` checks
  `state.machinery.operatorQualifiedTiers` (never written anywhere in `src/`) or an employed
  worker with `equipment_training`.
  `manage_workforce { action: "certify" }` with no `workerId` returns `UNKNOWN_WORKER` — the owner
  cannot hold the certificate. The potato harvester is T2, so `buy_machine` answers
  `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce` but the action it names needs a
  `workerId` the error does not mention.
- **Probe** (seed 1): `buy_machine potato_harvester_2row` → `TIER_NOT_QUALIFIED`;
  `hire_worker { role: "operator" }` → `OK`, `manage_workforce certify` → `OK` (6,000c),
  `buy_machine` → `OK` (used, 3,570,000c).
- **Fix**: either persist `operatorQualifiedTiers` when the owner certifies, or include the
  `workerId`/`hire_worker` step in the `TIER_NOT_QUALIFIED` data (`enablingSteps`).

## F11 — LOW — Rock-ingestion damage is charged on non-combine root lifters

- **Where**: `rockOutcome` is built for any crop on a field with `stoneLoad > 0`
  (`crop-completion-harvest.ts:1146`, `crop-zone-commit.ts:467`) and the whole-field
  `postHarvestLedger` is not guarded by `isCombine`.
- **Probe** (seed 1): potato (root crop, `potato_harvester_2row`) still receives the 25,000c
  `Rock ingestion repair` bill.
- **Fix**: gate the rotor-ingestion branch on a combine-bound harvest
  (`isCombineHarvestCrop(cropId)` or `isCombine`) in both paths; price root-lifter stone damage
  through the existing seeded `stones.damage` roll only.

## F12 — LOW — Stone-bruise grade downgrade is load-independent

- **Where**: `crop-completion-harvest.ts:1335-1344` sets `bruisePct = 2 + 6` whenever
  `rockOutcome.damageCostCents > 0` for potato/pumpkin, independent of `stoneLoad`. The settlement
  grade ladder only downgrades at `bruisePct >= 10`
  (`market-sale-paths.ts:684-693`).
- **Impact**: one stone in the seedbed (`load 1`) and a fully stony field (`load 3`) both book
  `bruisePct = 8` and both keep `US No. 1`; the grade thread only fires after an additional
  `daysDelayed > 7` (+2). The bruise channel the docs describe is largely masked.
- **Fix**: scale the bruise sample by the crop sensitivity curve
  (`stoneBruiseRiskPct(stoneLoad, cropId)`) instead of a fixed 6-point bump, or lower the
  downgrade threshold to match the published risk scale.

## Confirmed working (no finding)

- Caller-supplied sale prices are refused (`INVALID_SALE / CALLER_PRICING_IGNORED`) and the
  engine quote settles the sale (`sell_spot` → `OK`, `cashDelta` positive).
- `spotQuoteForLot` / `settledLotPriceCents` use the docked lot value as a cap
  (`source: "lot-value"`, `priceCentsPerUnit < gradeAdjustedMarketPriceCents`).
- `stone_pick` is reachable, decrements `stoneLoad` 2 → 1 (`crop-operations.ts:2088-2130`), and
  improves harvested quantity (4,609 → 4,924 cwt per zone).
- The whole-field harvest path calls all stone/rock helpers (no dead export).

---

## Implementation status

Re-verified 2026-12-30 against the current tree. Some findings were already fixed by
other work in the tree before this implementation pass (F3, F6, F7); the rest were
implemented here. The pre-fix evidence above is kept intact, and the re-run probe output
is at [probes/probe-stone-bruise-season.post-fix.output.jsonl](probes/probe-stone-bruise-season.post-fix.output.jsonl).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified | `src/farmbench/engine/harvest.ts#boundMachineIdFor`; `crop-completion-harvest.ts#applyHarvestCompletion` (harvestMachine lookup, `applyHarvestDowntime`); `crop-zone-commit.ts#settleZonedRockIngestion` | `tests/unit/engine/stone-bruise-rock-ingestion.test.ts` → F1: completed order (`machineId: null`, `lastMachineId: 'M-COMBINE'`) sets `outOfService: true`, `readyTick = tick + 8` |
| F2 | HIGH | Implemented and verified | `crop-zone-commit.ts#settleZonedRockIngestion` (once-per-work-order ledger memo guard) | `stone-bruise-rock-ingestion.test.ts` → F2: two-zone commit posts exactly one `Rock ingestion repair` |
| F3 | HIGH | Already fixed in tree, re-verified | `crop-zone-commit.ts#settleZonedHarvest` folds `soilGradingQualityFactor({ stoneLoad, cropId })` into `valueFactor` | post-fix seed-1 probe: zoned STONY lot 4,211,352c vs CLEAN 4,787,532c (`0.88×` price drag); `zoned-harvest-parity.test.ts` stone-dockage test passes |
| F4 | MEDIUM | Implemented and verified | `observe-views.ts` stone block uses `representativeFieldStand(field)`; `registry-work-orders.ts` `stone_pick` gate uses `representativeFieldStand(field)`; `observe-alerts.ts` already resolved zoned stands via `fieldZoneStands` | `stone-bruise-rock-ingestion.test.ts` → F4: zoned potato observation reports `stoneCeiling: 0`, `stoneBruiseRiskPct: 12` |
| F5 | MEDIUM | Implemented and verified | `machinery-configure.ts` accepts `rockTrapEngaged` (writes `machine.rockTrap.engaged`); `input-schema-fallbacks.ts` advertises `rockTrapEngaged`/`rock_trap_engaged`; harvest machine lookup now resolves the retained binding so the trap is read at completion | `stone-bruise-rock-ingestion.test.ts` → F5: `configure_machine` returns OK with `rockTrap.engaged: true`; a trapped combine posts no rock repair |
| F6 | MEDIUM | Already fixed in tree, re-verified | `tool-codes.ts` registers `NO_CONTRACT` in `DOMAIN_REJECTION_CODES`; `market-sale-paths.ts#noContractRefusal` returns `enablingTool: 'sign_marketing_contract'` | `tests/unit/produce-holding-readiness.test.ts` (`isKnownToolCode('NO_CONTRACT')`), `tests/unit/engine/root-cellar-frost.test.ts` (sell_spot returns `NO_CONTRACT`, not `HARNESS_ERROR`) |
| F7 | MEDIUM | Already fixed in tree, re-verified | whole-field `crop-completion-harvest.ts` quantity no longer applies the stone dock; the single fold is `soilGradingQualityFactor` | post-fix seed-1 probe: whole-field STONY 10,800 cwt @ 814 vs CLEAN 10,800 cwt @ 925 (`0.88×` value only); `zoned-harvest-parity.test.ts` stone test |
| F8 | MEDIUM | Implemented and verified | `crop-zones.ts#harvestZone`/`buildZoneHarvestLot` stamps `stoneLoad` and `rockIngestionDowntimeDays`; `crop-zone-commit.ts#settleZonedHarvest` exposes `stoneLoad`/`rockOutcome` into the zoned lot | `stone-bruise-rock-ingestion.test.ts` → F8: zoned dry-bean lot has `harvestReport.stoneLoad: 2` and `rockIngestionDowntimeDays: 2`; post-fix probe shows zoned potato lots carry `stoneLoad: 2` |
| F9 | MEDIUM | Implemented and verified | `tools/registry/observability.ts` `get_field_status` row publishes `stoneCeiling`, `stoneBruiseRiskPct`, `stoneBruiseDockageShare`, `stoneStrikeOddsPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` and the `stonePick` hint | `stone-bruise-rock-ingestion.test.ts` → F9: status row has ceiling 0, risk 12, after-pick 1, and `stonePick` |
| F10 | LOW | Implemented and verified | `tools/registry/machinery.ts` `TIER_NOT_QUALIFIED` (buy and lease) now carries `requiresWorkerId` and `enablingSteps`: `hire_worker` → `manage_workforce certify` | `stone-bruise-rock-ingestion.test.ts` → F10: error names both steps |
| F11 | LOW | Implemented and verified | `crop-completion-harvest.ts` and `crop-zone-commit.ts` gate `rockIngestionOutcome` on `isCombineHarvestCrop(cropId) \|\| isCombine`; the seeded `stones.damage` roll is independent of the rock ingestion outcome | `stone-bruise-rock-ingestion.test.ts` → F11: a potato harvester on a stony field posts no `Rock ingestion repair`; combine crop still does |
| F12 | LOW | Implemented and verified | `crop-completion-harvest.ts` bruise sample uses `stoneBruiseRiskPct(field.stoneLoad, crop.id)`; `crop-quality.ts#harvestQualityOverlay` potato overlay bruise also follows the sensitivity curve; `crop-zone-commit.ts#settleZonedHarvest` stamps zoned `bruisePct` and `crop-zones.ts` writes it on the zoned lot | `stone-bruise-rock-ingestion.test.ts` → F12: potato load 0 → `bruisePct: 2`, load 2 → `bruisePct: 14`, and grades differ |

### Intentional behaviour changes

- **Combine-only rotor ingestion (F11).** `rockIngestionOutcome` now applies only to combine
  harvests (`isCombineHarvestCrop(cropId) || isCombine`). Root lifters (potato, sugar beet,
  pumpkin) no longer receive the 25,000c rock-ingestion bill or the two-day downtime; they keep
  only the seeded `stones.damage` roll (8,500c × load + condition loss).
- **Multi-zone rock is billed once per work order (F2).** The once-per-order guard is the ledger
  memo `Rock ingestion repair (<orderId>) <fieldId>`.
- **Machine binding at completion (F1, plus F5).** Harvester lookups now use
  `boundMachineIdFor(order)` (`order.machineId ?? order.lastMachineId`), so combine settings,
  rock-trap state, condition loss and grain-tank fill all see the machine a completed order
  actually used.
- **Zoned lots now carry `bruisePct`, `stoneLoad` and `rockIngestionDowntimeDays` (F8, F12).**
- **`configure_machine` accepts `rockTrapEngaged` (F5).**

### Additional correctness fixes in the same scope

- Whole-field and zoned stone-damage rolls (`Harvester stone damage`) no longer depend on
  `rockOutcome.damageCostCents > 0`; they are gated by `isStoneSensitiveCrop` + `stoneLoad > 0` +
  not trapped, so root lifters keep the seeded stone strike after F11.
- Zoned `Harvester stone damage` postings are also once-per-work-order and use the retained
  machine binding for the condition loss.
- `get_field_status` stone readout resolves the crop from zone stands, matching observation.

