# 6 — Harvest

`harvestZone` targets a single zone and is fanned out once per successfully planned zone; per-zone maturity/PHI gates are enforced before settlement.

- `[SOURCE]` `src/farmbench/engine/crop-zones.ts#harvestZone:878-…` resolves one `input.zoneId`, rejects `ZONE_NOT_FOUND`, and produces `{zones, lot}`; `planHarvestFanout` (`zone-fanout.ts:190-245`) pre-filters `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`. Live caller: `src/farmbench/engine/crop-zone-commit.ts:375` calls `harvestZone` once per committed zone and writes the harvested zones plus the lot into state.
- `[PROBE]` `planHarvestFanout` on the seed-1 realism field (no standing crop) returned `Z-01 ZONE_NOT_MATURE` and a synthetic missing zone `ZONE_NOT_FOUND`; the harvest fanout notice head-lined both (stage 3). No lot was created because no crop was mature — runtime evidence covers skip behavior, not positive settlement.
- `[SOURCE]` `crop-zone-commit.ts:375-400` derives `zoneAcres` from the zone record and computes `lotQuantity`/`lotUnit` per zone, then posts the lot; `lat.md/spatial-realism.md#Field zones:13` lists the three per-zone harvest gates and the 15.5% moisture / 8% cracked-grain grade breaks.
- `[SOURCE]` `bun test tests/unit/engine/crop-zones.test.ts` (12 pass) covers harvest helpers.

**Works:** per-zone maturity gating and one-zone-at-a-time settlement are live. **Broken for an agent:** skipped harvest zones appear only in the transient tool notice (stage 3), so a partial harvest can be forgotten. **Fix:** persist per-zone harvest outcomes on the order/state as stage 3 suggests.
