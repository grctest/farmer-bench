# Verification — mixed flower + oilseed sunflower farmer

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe; no `bun test`, no check chain, no model provider).

## What was verified (source-first)
- Distinct ids: `CROP_IDS` contains `sunflower`, `cut_flowers`, `sunflower_flowers` (`schemas.ts:43-61`); `FLOWER_CROP_IDS` (`:68`); `isFlowerCropId` rejects oilseed `sunflower` (`flower-contract.ts:67-69`).
- Lot namespace: flower lots are `FL-${order.id}` (`crop-completion.ts:1538`); oilseed lots follow the grain `L-` path.
- Varieties: named flower rows in `varieties.json:95-130`, served by `varietiesForCrop`/`rankVarieties`.
- Rotation/field memory: `crop-plan.ts#recordCropPlan:167,309-311` (flower refusal); `field-history.ts#withFieldHistory`, `#rotationAcceptance`, `#yearsSinceHistoryCrop`, `#rotationDiversityIndex`.
- Shared labor: `labor-system.ts#createLaborSystem`, `#dailyLaborCycle`; `scheduler/index.ts#runScheduler:258`; `scheduler/work-orders.ts:93`.
- Units: `storage-logistics.ts#consumeInventoryQuantity`, `#isRootWeightUnit`; `postharvest.ts:241-278`; `market-sale-paths.ts#bushelOnlyLotBlock:283-304`.
- Channels: `markets.json:100-149`; `market-channels.ts:540-772`; `specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete`; `buyer-standing.ts#buyerStandingBlock`.
- NAV: `nav.ts#detailedNavSync`, `scoring.ts#navCore`; grep for flower/bunch/ornamental in `nav.ts` returns nothing.

## What was not verified
- Any runtime dispatcher path (probe not authorized).
- Actual cross-enterprise inventory/NAV allocation under one seed.
- Whether rotation diversity double-counts flower vs oilseed sunflower (same Sclerotinia host group, `crop-quality.ts:1624-1629`).
- Profitability of either enterprise.

## Search queries (scoped)
- `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`
- `grep cut_flowers|sunflower_flowers in varieties.json`
- `grep flower|bunch|ornamental in src/farmbench/engine/state/nav.ts` → none.
- `grep florist_direct|flower_cull in catalog/data/markets/markets.json`
- `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`

## Evidence summary
| Class | Count | Examples |
|---|---|---|
| source-verified | 6 findings | MX-01..MX-06 |
| committed-artifact | 0 | none |
| runtime-probed | 0 | not authorized |
| historical | prompt notes | "still open" notes treated as leads |

## Stale-reference check
The prompt premise "no flower crop id, no flower lot-id namespace, no stem/bunch unit" is stale: current source has flower ids (`schemas.ts`), the `FL-` namespace (`crop-completion.ts:1538`) and the bunch unit (`flower-contract.ts:25`). The genuinely open item is the pre-season crop-plan refusal (MX-01) and the NAV slice (MX-02).
