# Gate 8 - Valued and refused correctly

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

Honey and hive outlets must consume the same grade, taint, residue, withdrawal and standing
truth; no premium relabel and no weaker outlet.

## Trace tuple

- **Tool/action and schema**: `sell_product` (honey `spot`/`auction`/`processor` channels),
  `manage_bees action=sell_hive|dispose_colony`, `manage_bees action=grade|standing|storage`,
  `clear_honey_residue`, food-bank donation and neighbour sale (`donate`, `sell_direct`).
- **Registration and availability predicate**: `sell_product` admitted while apiary/livestock
  or value-added inventory exists; hive/disposal actions under `manage_bees` `M/A/E`.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`;
  `registry-livestock-bees.ts#manageBees`; `engine/bees.ts#sellHiveColony`, `#disposeColony`;
  `engine/community.ts#neighbourSaleBlock`.
- **Engine mutation**: inventory and apiary removal, ledger postings.
- **Scheduler/Night caller**: N/A for the sale; standing is re-derived by the apiary tick.
- **Persisted state**: honey `InventoryLotState` (`grade`, `valueCents`,
  `lotHoldUntilTick`, optional residue result), colony `honeyGrade`, `buyerStanding`,
  `chemicalResidueViolation`, `honeyWithdrawalUntilTick`.
- **Observation/alert**: `honeyTradeBlocked` codes, `buyerChannelGate` codes,
  `HONEY_WITHDRAWAL_ACTIVE`, `HONEY_RESIDUE_VIOLATION`, `BUYER_SUSPENDED`,
  `BUYER_CHANNEL_CAP`, hive-sale codes.
- **Recovery action**: harvest after withdrawal, `clear_honey_residue`, wait, split sales,
  re-establish a colony.
- **Buyer/disposal gate**: `food-safety.ts#apiarySaleBlocked`, `#lotGradeHoldQuarantineBlock`;
  `apiary-quality.ts#buyerChannelGate`, `#buyerStandingPremiumPct`;
  `registry-apiary-harvest.ts#honeyTradeBlocked`.
- **Ledger/NAV settlement**: `livestockSaleBookValueEntries` posts proceeds debit, inventory
  credit and margin/loss; honey grade also prices the NAV bucket
  (`scoring.ts#environmentalQualityBreakdown`).
- **Exact source symbols**: `apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`,
  `#buyerStanding`, `#buyerChannelGate`, `#buyerStandingPremiumPct`,
  `#buyerStandingPriceMultiplier`, `#colonyDisposalGrade`;
  `registry-livestock-sales.ts#honeyStateGrade`; `specialty-contracts.ts#derivedApiaryBuyerStanding`.
- **Evidence class**: source-verified (sell tests read as committed-artifact).

## Valuation facts

- Honey grade haircuts: A 0, B 0.1, C 0.28, processing 0.6 (`grade-discounts.ts#GRADE_DISCOUNTS`),
  matching the apiary price multipliers 1 / 0.9 / 0.72 / 0.4.
- Grade is derived from persisted state: moisture, floral purity, crystallization, smoke taint,
  and health (<70 costs 0.2 purity/point). A residue violation or >=25% smoke taint forces
  `processing`.
- At sale, the payable grade is the **worst** of the lots' persisted grades and the live
  colony grade (`honeyStateGrade`), and a caller-declared grade can only lower it
  (`manageBeesGrade` rejects caller moisture/purity/crystallized/residue args).
- Buyer band premiums: preferred +6%, reliable +2%, watch 0, suspended -15% and blocked;
  channel caps 2,000 / 500 / 100 lb for preferred / reliable / watch-or-worse. A new farm
  derives `watch` (score 54) in year 0 because `buyerStanding` starts from 0.8 fulfilment and
  `yearsTrading = yearIndex + 1`.
- Hive sale prices `entry.valueCents * buyerStandingPriceMultiplier(band, premium)` and refuses
  a reserved, dead, withdrawal-active or distressed colony.

## Bypass attempts

| Attempt | Result |
|---|---|
| Relabel honey grade via `manage_bees action=grade` | Rejected; caller grade keys are echoed as `ignoredArgs`; sale uses worst-of state grades. |
| Alternate buyer/channel | Every honey cash outlet funnels through `sellLivestockProduct` (direct channels and the generic market path both call it), so the same hold/grade/standing gate applies. |
| Donation / neighbour gift | `community.ts#neighbourSaleBlock` applies `apiarySaleBlocked` and the shared lot hold/traceability gate; donated standing is neutralized in NAV. |
| Processing outlet | No honey processing line exists; `processed_*` outlets do not accept raw honey. |
| Insurance / salvage / collateral | Shared outlet block reads the same lot hold/residue; a pledged lot needs a lien release. |
| Forced sale / ownership transfer | `sell_hive` is the only colony transfer; `dispose_colony` is the dead exit. No apiary lien seam exists (apiary is not a collateral type in `resolveCollateralValueCents`). |
| Oversupply discount | `withHoneyOversupplyOnLot` has **no caller**, so a lot never carries the discount; the specialty path reads it as zero. The discount is not applied anywhere (BE-16). |
| Hive sale with a residue violation | `sellHiveColony` checks withdrawal but not `chemicalResidueViolation`; a colony whose honey is condemned can still be sold as a hive (BE-20). |

## Refusal versus discount

Grade C and `processing` honey are **discounted, not refused**: a C lot sells at the C quote
and a processing lot at 0.4, unless the buyer band is suspended (then `BUYER_SUSPENDED`).
The prompt's expected "grade C/processing refused at every buyer" is therefore refuted by
design: refusal is driven by hold/residue/suspended standing, not by grade alone.

Result: **FAIL** - the honey outlet cannot accept engine-minted lots at all because they are
untraceable (BE-12); the oversupply discount is dead; and the hive outlet bypasses the residue
gate.
