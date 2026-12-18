# Stage 1 - Orientation

Re-audit, source-verified; no runtime probe was run.

## What works

- `manage_bees action=offers` returns generated pollination offers with field,
  crop, window (`startDay`/`endDay`), fee per hive, `maxHives`, `requiredHives`
  and a `settlementRisk` label; `action=inspect_contracts` returns the persisted
  contracts and `action=accept_contract` / `cancel_contract` are routed through
  `registry-apiary-contracts.ts#manageApiaryContracts`.
- `get_field_status` publishes the stand's stage, `gddAccrued`, `gddTarget`,
  `predictedFloweringDay` and an explicit advisory `floweringProjection`
  (`observability.ts` lines 713-722).
- Apiary observation exposes colony condition, bloom calendar, split blockers,
  winter risk and, for colonies already in a contract, `bloomOverlapDays`,
  `deliveryBasis` and `settlementRisk` (`observe-views.ts` lines 4420-4489).

## Gaps for an agent

- There is no alert or notice for an upcoming offer window or a contract end
  day; offers disappear from the list once the window starts (acceptance gate
  `registry-apiary-contracts.ts` lines 399-413), so the agent must poll daily
  (M7).
- The offer window and the field's `predictedFloweringDay` are different
  projections (one day's GDD vs a fixed 12 GDD/day) with no reconciliation
  (M2).
- `pollination` detail in field status only appears while the stand is already
  `flowering`, and its hive need compares hives/acre to an absolute hive count
  (M4).
- Settlement risk is a text label; the numeric multiplier that settlement will
  apply is not shown (M3).
- `inspect_contracts` is not named in the `manage_bees` tool description
  (`tools/livestock/apiary.ts` line 51), so discovery depends on error hints or
  docs.

## Verdict

**Exposed and functional**, but the timing decision is under-informed: windows
and bloom state are readable, the overlap and the settlement price are not.
