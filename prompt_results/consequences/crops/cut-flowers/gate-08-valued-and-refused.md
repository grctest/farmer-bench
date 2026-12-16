# Gate 8 — Valued and refused correctly (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes `persistedFlowerSaleGrade` (`src/farmbench/engine/flower-quality.ts:235`): `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts:470`) reads the lot's persisted grade, never a caller label.
- A bunch lot cannot settle as grain: `flowerLotMassPathRefusal` (`flower-enterprise.ts:61`) and `FLOWER_BUNCH_ONLY_CODE` (52) refuse mass-based paths.
- Demand is capped by `floristDemandCapBunches` (430) between `FLORIST_DEMAND_MIN_BUNCHES`/`MAX_BUNCHES` (38-39); `flowerDemandHeadroom` (447) bounds one settlement per crop/year/day.
- `cull` is excluded from the florist outlet and exits only through paid `disposeFlowerLot` (680).
- A caller cannot lift `cull` to `florist_a`: grade comes from persisted `storageQuality.flowerQuality`.

Evidence: source-verified / committed-artifact.
