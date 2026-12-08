# Stages 11–12: interaction with the crop/enterprise, resale/auction/NAV

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 11 crop/enterprise | Stage 12 resale/NAV |
|---|---|---|
| Public tool/action | `start_work_order`; harvest | `sell_machine` (`machinery.ts:1445`) |
| Registration & availability | bloom window, cooler | machine owned/unleased |
| Handler | `applyCropWorkOrderCompletion`; `applyFieldOperationCompletion` | `machineSaleQuoteCents` |
| Engine mutation | books cut/grade/lot | removes machine, posts cash |
| Scheduler/Night | `runTick` | NAV each tick |
| Persisted state | flower lot quality | `resaleValueCents` |
| Observation/alert | bloom/rain/labour | sale payload |
| Ledger/NAV | sale settlement | cash/machinery/gain |
| Exact symbol | `flowerStandHarvestReady` `crop-zones.ts:711`; `FLOWER_CROP_IDS` `schemas.ts:68` | `resaleValueAtCondition` `machinery.ts:488`; `auctionRealisedGrossCents` `:1822` |
| Evidence class | source-verified | source-verified |

## Stage 11 — Interaction with the crop and enterprise served

- `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']`
  (`catalog/schemas.ts:68`); `crop-zones.ts` opens a repeat-cut flower zone
  only at `flowering` inside a catalog cut window with cuts remaining
  (`:711-725`), and carries the catalog cutting plan (`:296`, `:506-545`).
- A cut books a flower lot with grade/vase-life quality
  (`flower-contract.ts`; `zone-observability.ts:619-640`) and is gated by
  cooler capacity through the flower cooler structure
  (`scenario.ts:170`). Enhancement note: the cooler gate and the hand-cut
  labour posting live only on the whole-field path
  (`crop-completion.ts:1445-1478`, `:1520-1526`); zoned cuts
  (`crop-zone-commit.ts:461-500`) bypass both (NEW-02).
- `buildObservation` reports bloom, rain and labour context; the grade effect
  persists into the lot sold at settlement.

## Stage 12 — Resale, auction and NAV

- `resaleValueAtCondition` prices from persisted condition/hours
  (`machinery.ts:488-500`, `:565-580`); leased kit is worth zero (`:570`).
- `auctionRealisedGrossCents` applies condition, hours, age, market noise and
  the reserve check (`:1822-1918`); `auctionSettlement` deducts commission
  and transport.
- `sell_machine` removes the row (`equipment-acquisition.ts:89-103`) and NAV
  counts the machinery bucket (`scoring.ts:801`), so the asset and the
  proceeds are never both counted.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 11 Crop/enterprise | Fully functional on whole-field cuts; partial on zoned cuts | bloom gate, exact scope, grade lot and cooler capacity are live; zoned cuts skip cooler/labour (NEW-02) |
| 12 Resale/NAV | Fully functional | condition truth, fees, single settlement, NAV |
