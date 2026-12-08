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

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe, no `bun test`, no lat CLI):

- MX-01 confirmed: `crop-plan.ts:165-169` and `:309-314` reject flower plans with `NON_BUSHEL_LOT_CODE`.
- MX-02 confirmed: `nav.ts:78-80` -> `scoring.ts:1647-1662` has zone/lot/head lines only.
- MX-03 confirmed: `storage.ts:1347-1368`; `crop-quality.ts:1253-1264`.
- MX-04 confirmed: `specialty-contracts.ts:1019-1020,1033,1061`.
- MX-05 confirmed: `crop-completion.ts:1595-1626`.
- MX-06 confirmed: `cut_flowers.json:53-60`; `varieties.json:94-133`.
- Resolved claims re-checked: flower variety rows, `FL-` lot prefix, `flower_cull` vs `oil_crush` (`markets.json:100-149`), AUD-02 flower heat rules (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`). The prompt note "AUD-02 still open" is stale for the ornamental block.
- Cross-report: the shared flower-side cooler-capacity defect found in this pass is filed once as NEW-01 in the minimum-input flower report (`prompt_results/agent-readiness-v6/minimum-input-flower-farmer/findings-and-fixes.md`), not duplicated here.
- Resolved-list ID collisions (MX-04/MX-05/MX-06) annotated as historical numbering.

Queries/reads used: `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`; `grep flower|bunch|ornamental in nav.ts/scoring.ts`; `grep premiumCentsPerBu`; `grep provenance|confidence|source in cut_flowers.json`; direct reads of `crop-plan.ts` 140-340, `timing-curves.ts` 650-709, `crop-zones.ts` 1480-1511, `field-history.ts` 1-280, `specialty-contracts.ts` 990-1049, `varieties.json` 90-134, `markets.json` 95-164.

Evidence-class summary: source-verified for all re-checks; no committed-artifact, runtime-probed or historical claim was added; 0 new findings. What could not be re-verified: runtime separation of inventory/NAV under one seed.
