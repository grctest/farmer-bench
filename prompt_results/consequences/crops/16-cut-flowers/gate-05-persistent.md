# Gate 5 — Persistent

**Gate verdict: Partially functional.** Demand settlements, cull grades, decay stamps, field history and rotation memory survive ticks/phases and the YAML/persistence layer. Two items do **not** persist as the prompt expects: the annual stand is silently renewed with a reset cut counter at day 365 (F13), and `flowerDemandRolloverSnapshot` — the intended replay pin — has no production caller (F15).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `end_day`/`end_phase`/`reflect`; `settle_florist_demand`; `create_planting_work_order` (successor). |
| Registration / availability | Clock group 78/79/80; dispatcher owns the real transition (`dispatcher.ts#invokeToolCore`, `clampSleepToHorizon`). |
| Handler | `advanceFieldCrop` (`crop-completion.ts:1866`), `flowerCutCycleForYear` (`phenology.ts:381`), `flowerDemandRolloverSnapshot` (`flower-enterprise.ts:765`), `unharvestedCarryoverFitnessFactor` (`field-history.ts`). |
| Engine mutation | Day-365 `flowerCutting` → `{cutsThisYear:0, cycleStartYearIndex:Y+1, cycleStartDay:1}` (`crop-completion.ts:1883-1895`); `storageQuality.lastFlowerDecayOrdinal` stamped each Night; settlements appended, never deleted. |
| Scheduler / Night caller | Day-365 night in `advanceFieldCrop`; Night `advanceStoredCropQuality`; `advanceFlowerEnterpriseNight`. |
| Persisted state | `extendedSystems.flowerDemand.settlements` (persisted via `persistence/persisted-json.ts:139-140` `extendedSystems`), `inventory[].grade`, `fieldHistory`, `structures[].condition`. |
| Observation / alert | `get_flower_enterprise_budget` per year (reads `yearIndex` param), `get_notices`, `get_inventory`, `get_field_status`. |
| Recovery action | Replant in year 2 (`createPlantingWorkOrder`), re-hold, re-settle (new day key), dispose. |
| Buyer / disposal gate | `persistedFlowerSaleGrade` floors to cull across years; `ALREADY_SETTLED` per `${Y}:${crop}:${day}`. |
| Ledger / NAV | Ledger postings carry clock `yearIndex/day` and survive snapshots; standing-crop NAV at day 365 uses remaining-cut value (`crop-valuation.ts#growingCropValueCents:61-66`). |
| Evidence | **source-verified**; **committed-artifact** for `lat.md/crops.md:152` claim about the rollover pin. |

## Persistence assertions (365 / 730 days)

- **Demand settlements** — `FlowerDemandSettlement` rows include `yearIndex`, `day`, `key`, `soldBunches`, `culledBunches`, `revenueCents` (`flower-enterprise.ts:93-105`). `flowerDemandHeadroom` filters by `cropId` **and** `yearIndex` (`:457-459`), so a year-2 draw does not consume year-1 capacity; rows are never cleared. `flowerDemandRolloverSnapshot` exposes `settlementKeys` sorted and `culledBunches` for a year (`:765-790`) but has **no caller** (F15).
- **Cull grade / vase life** — `advanceStoredCropQuality` writes `grade: decayed.grade`, `flowerQuality`, `storageLossPct`, `lastFlowerDecayOrdinal` into the lot (`crop-quality.ts:1350-1363`). A cull lot cannot be regraded upward by any buyer (`persistedFlowerSaleGrade:235-249`). Replayed Night passes are idempotent on the same ordinal (`:1286-1291`).
- **Rotation history** — `fieldHistory` and `zoneHistoryContributions` are persisted and read by `rotationPathogenPressure` and `unharvestedCarryoverFitnessFactor`; cut-flower membership in the Sclerotinia group means a diseased `sunflower`/`dry_bean` predecessor lowers successor quality (F4 path).
- **Cooler state** — `structures[].condition`, `infrastructureAssetId`, `holdingTempC/RH` persist; a failed asset makes every lot stamped to it settle as cull (`flowerLotHoldingFailed`). Cooler operating cost is once-keyed per `${structureId}:${Y}:${d}` (`infrastructure-assets.ts:676-690`), so replay does not double-post.
- **Cut counter — the exception (F13)** — `advanceFieldCrop` at `day===365 && phase==='night'` calls `flowerCutCycleForYear(stand.flowerCutting, yearIndex+1, 1)` (`crop-completion.ts:1883-1895`), which resets `cutsThisYear` to 0 for any year > `cycleStartYearIndex` (`phenology.ts:386-392`). Annual stands are **not** expired at day 365 — only perennials are (`:1871-1879`, gated on `valuation.kind==='perennial'`). A partially cut annual stand therefore survives into year 2 with a fresh four-cut allowance and no replanting/seed charge, despite `stand_life_years:1`. `lat.md/flowers.md:21-27` describes the counter as authority "across resets and the year boundary" and `lat.md/crops.md:152` says the rollover pin prevents a repeat harvest from resetting cuts twice, but the pin only checks replay determinism, not the reset itself.
- **Replay determinism** — `assertFlowerCutRolloverReplay` is called from `harvestZone` (`crop-zones.ts:1277`) and asserts the normalizer result matches the caller's cycle; a fourth cut writes only one `cutNumber` lot per window and `assertFlowerCutRolloverReplay` fails loudly on divergence (`FLOWER_CUT_REPLAY_DIVERGED`, `:1152`).

## Per-entity verdict (gate 5)

| Entity | Persistence verdict |
|---|---|
| Crop | Field history/rotation survive; annual stand-life bound not enforced (F13). |
| Stand | Cut counter replay-stable within a year but silently resets at day 365 (F13). |
| Bunch lot | Grade, decay stamp, cull status persist across tick/phase/year; no upward regrade. |
| Florist outlet | Settlement keys and headroom persist by year; rollover snapshot helper unwired (F15). |
