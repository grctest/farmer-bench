# 49 findings-and-fixes (severity-ranked)

No Critical finding source-verified in this persona. IDs RF49-* are this audit; RF-01/03/06/07 are historical prompt labels re-derived.

## RF49-01 — Medium — caller-forged water quality persists
Evidence (source-verified): `waterLivestock test` persists caller `nitratePpm/salinityPpt/heated` into `herd.waterQuality` (`registry-livestock.ts:2092-2117`); `reserves` accepts caller `tMinC/heatedWater` (`registry-livestock-depth.ts:212-228`).
Fix: in `waterLivestock` (`registry-livestock.ts#waterLivestock`) derive nitrate/salinity/heated from state ops/weather (`effectiveWaterHeated`, `waterOpsFor`) or a catalog lab result keyed by lot/herd; treat caller values as `ignoredArgs`. In `manageLivestockDepth#reserves` ignore caller `tMinC/heatedWater` echoed as ignored.
Regression positive: state-derived unsafe water (unheated, tMin<0) → test returns UNSAFE/frozenFraction>0 regardless of caller nitratePpm=0/heated=true. Negative: caller `heatedWater=false` on heated state does not lower reported cover.

## RF49-02 — Medium — `feed` has no idempotency key; retry double-debits
Evidence: `feedLivestock` (`registry-livestock.ts:489`) checks stock/lot/integer only; no claimed-key check (contrast `husbandry_task` tick claim `animal-care.ts:456-473`).
Fix: add optional `idempotencyKey` to feed schema in `livestock.ts#livestockToolEntries` + `input-schema-fallbacks.ts`; in `feedLivestock` stamp/check a persisted key on `herd.feedLot` (or notices seam) before debits; replay returns prior `consumedComponents` with `duplicate:true`.
Regression positive: same key+args twice → one debit, identical response. Negative: different key, second real feed → debits again.

## RF49-03 — Medium — trough undersizing does not discount intake/gain
Evidence: `herdDiscipline` trough leg (`livestock-husbandry.ts:489-502`) adds flat health penalty only; bunk leg (`:521-532`) discounts gain/yield.
Fix: in `herdDiscipline` multiply `gainMultiplier *= share` (and yield by sqrt/share² per bunk precedent) when `!sizing.adequate`, keeping health leg; publish in notice.
Regression positive: half trough spaces → Night gain measurably lower than adequate troughs, same ration. Negative: adequate troughs → no change vs baseline.

## RF49-04 — Low — ration completeness not re-readable; forgeable advisory reads
Evidence: completeness only in feed response (`feed:1022-1049`); `growth_curve`/`reserves` omit it (`depth:191-234`); `get_winter_ration` accepts caller `tMinC/shelterKind/silageQuality` (`field-work.ts:1746-1756`).
Fix: add `rationCompleteness` to `manageLivestockDepth` growth/reserves responses from persisted `feedLot.components` via `evaluateRation`; in `get_winter_ration` ignore/echo caller thermal args, derive from weather+herd.
Regression positive: after feed, `reserves` shows completeness<1 with missing list without re-feeding. Negative: caller tMinC=-40 does not change winter ration vs state weather.

## RF49-05 — Low — `feedForGainKg` dead; no realised-FCR read
Evidence: only definition `calibrated-livestock.ts:144`; tick uses ratio inline `livestock-tick.ts:1482`.
Fix: either call `feedForGainKg` in tick/`growth_curve` report or delete export; add last-tick `feedKgConsumed/gainKg` to `speciesStageReport` path in `registry-livestock-depth.ts#manageLivestockDepth`.
Regression positive: growth_curve reports implied FCR ≈ baseline after a fed tick. Negative: unfed tick reports FCR null, not 0-divide.

## RF49-06 — Low — feed-hazard catalog only mineral profiles (historical RF-03)
Evidence: `FEED_COMPOSITION_CATALOG` two entries (`livestock-ration.ts:346-365`), hazard only on `mineral-mix`.
Fix: extend catalog profiles (copper/mycotoxin per feed SKU) consumed by `feedHazardFromCatalog` (`:367`), or document assay-only path in tool description (`livestock.ts:91`).
Regression positive: catalog moldy SKU without assay/caller flag → MYCOTOXIN_RISK refusal. Negative: clean catalog SKU feeds OK.

## RF49-07 — Low — minerals quantity not safe-integer
Evidence: `registry-livestock-followups.ts:647-657` finite check vs feed safe-integer `registry-livestock.ts:552-562`.
Fix: require `Number.isSafeInteger(quantityKg)` in minerals handler.
Regression positive: 10.5kg rejects VALIDATION_ERROR, lot untouched. Negative: 10kg debits exactly 10.

## Resolved / historical (not findings)
- RF-01: integer component debits + short-lot rejection live (`feed:820-849`).
- RF-06: `mineralBalancingDose/supplementMinerals` live callers (`followups:672-682`).
- RF-07: `assessBunkSpace` Night-live (`husbandry:521-532`); `sizeWater` remains RF49-03.
- `evaluateRation` Night-live (`husbandry:291-325`) — not advisory-only.
