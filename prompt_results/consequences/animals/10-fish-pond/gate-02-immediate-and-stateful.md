# Gate 2 - Immediate and stateful

The first material effect of each pond action must change persisted
`FishPondState`, health/survival/fingerlings, ration, water stamps, a notice,
inventory or a liability - not just a response payload.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Same eight entries as gate 1 (`crop-animal-expansion.ts:471-842`); keys `fieldId/acres`, `pondId/fingerlings`, `action/ration/points`, `workOrderId`, `quantityLb`. |
| Registration and availability predicate | Always registered in phase; no state predicate. |
| Handler | `buildFishPond`, `stockFishPond`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`. |
| Engine mutation | Direct state spreads below; each returns a replacement state the dispatcher commits. |
| Scheduler/Night caller | `advanceAquacultureNight` in the aquaculture TickSystem; the harvest order is the scheduler's only pond hook and it is settlement-skipped. |
| Persisted state | `extendedSystems.aquaculture.ponds`, `structures`, `inventory`, `ledger`, `notices`, `finance.cashCents`. |
| Observation/alert | `POND_CARE` notice on care; `POND_*` Night notices; `get_fish_pond_status`. |
| Recovery action | Next-day care/aerate/treat/repair; ration correction. |
| Buyer/disposal gate | Lien guard only; no fish buyer. |
| Ledger/NAV settlement | See the per-action table. |
| Exact source symbols | `buildFishPond` (`animal-enterprises.ts:1098-1199`), `stockFishPond` (1202-1284), `careForFishPond` (1452-1531), `aerateFishPond` (555-614), `treatFishPond` (617-677), `repairFishPond` (685-764), `advanceAquacultureNight` (811-1095), `harvestFishPond` (1287-1449), `sellFish` (1548-1655). |
| Evidence class | source-verified. |

## Persisted before/after by action

| Action | Before | After (persisted) | Ledger | NAV effect |
|---|---|---|---|---|
| `build_fish_pond` | no pond; no `POND-` structure; cash C | pond with `installedYearIndex/Day`, fieldId, acres; structure `condition 100`, `resaleValueCents = acres*400000`; cash C-capital | debit `equipment`, credit `cash` (1166-1169) | holding neutral (cash down, structure up); forced basis -50% of the structure |
| `stock_fish_pond` | pond unstocked | `fingerlings`, `stockedYearIndex/Day`, `growthDays 0`, `healthPct 100`, `survivalPct 100`, `lastCare* today`, `ration 'plan'`; cash -300/fingerling | debit `livestock`, credit `cash` (1242-1245) | cash down with **no** pond-fish asset bucket: immediate NAV write-off until harvest |
| `manage_fish_pond care` | health/ration/last-care | health `+10` capped 100; `lastCare*`; `ration`; 500c | debit `feed`, credit `cash` (1490-1493) | cash down; no direct asset offset |
| `... aerate` | oxygen/stamp | oxygen `+30` clamped; `lastAerate*`; 800c | debit `fuel`, credit `cash` (582-585) | cash down |
| `... treat` | disease/health/stamp | disease `-50` clamped; health `+5` capped; `lastTreat*`; 1200c | debit `veterinary`, credit `cash` (644-647) | cash down |
| `... repair` | structure condition / pond conditionPct | structure condition and resale restored by `applyStructureConditionWrite`; `conditionPct` updated; 400c/point | debit `repairs`, credit `cash` (722-730) | NAV rises by 4,000c per restored point for a 400c charge (see FB-FISH-06) |
| Night advance | stocked pond | integer `fingerlings` down; `healthPct`, `survivalPct`, `growthDays`, `oxygenPct`, `diseasePressurePct`, `waterDeliveredLToday`, `waterShortagePct`; structure condition down; `losses/cash` disposal | `postLedgerEntry(... 'Fish pond mortality disposal')` (1017-1031) | cash down by 5c per dead fish; structure NAV down |
| `harvest_fish_pond` | stocked pond, active order | work order `complete`; pond cleared of fingerlings/health/survival/growth/water/oxygen/disease/condition/worst-night/matured stamps; `residueLb` set; new `FISH-...` lot | none | inventory up by lot value |
| `sell_fish` | `fish` lb lots | lots consumed (or quantity/value reduced); cash + revenue | debit `cash`, credit `livestock_sales` (1633-1640) | cash up; inventory down |

## Clamps and single writes

- Night health is clamped to `[30, 100]`
  (`animal-enterprises.ts:891-901`), survival to `[40, 100]`
  (909-912), growth to `[0, FISH_GROWTH_DAYS]` (923-927), oxygen and disease to
  `[0, 100]` (`clampPondPct`, 500-503), water shortage to `[0, 1]`
  (879-882), structure condition to `[0, 100]` (1002-1005).
- Care/aerate/treat are guarded once per pond-day
  (`ALREADY_CARED` 1466-1471, `ALREADY_AERATED` 565-570,
  `ALREADY_TREATED` 627-632); repair is bounded by missing points
  (703-713, `NOTHING_TO_REPAIR` 704).

## Gate verdict

**Partially functional.** Every reachable action mutates persisted state and
posts a balanced entry. The harvest mutation exists in the engine but is not
reachable publicly (FB-FISH-01), and stocking has no NAV asset offset
(FB-FISH-07/economic result).
