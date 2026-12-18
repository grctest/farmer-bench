# Gate 8 - Valued and refused correctly

Structure/asset and stored-product outlets must consume the same condition,
spoilage, safety and grade truth; no caller label or weaker outlet may
launder it.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_structure` (`structureId`; caller price/transport keys ignored), `sell_spot`/`sell_direct`/`settle_elevator` (crop lots), `sell_product` (finished goods), `claim_non_crop_loss`, `claim_crop_loss`, `pledge_collateral`, `enroll_insurance`, `donate`/feed-diversion outlets. [source-verified] |
| Registration/availability predicate | Machinery sale 46.6, markets/storage/insurance entries as registered; in-use and lien predicates gate structure sale. [source-verified] |
| Handler | `structures.ts#structuresToolEntries`; `market-channels.ts`; `markets.ts`; `insurance.ts`; `lender.ts`; `storage.ts`. [source-verified] |
| Engine mutation | `structureInUse` refuses inventory-positive, diesel-delivery-in-transit, herd-housed, laid-up-machine-sheltering, energy-site/digester-backed, processing/post-harvest-line-backed and actively bound structures with `PRECONDITION_FAILED` + reason + enabling tool; `lienSaleGuard` refuses pledged structures with `SALE_REQUIRES_LIEN_RELEASE` and writes the covenant marker; `structureResaleValueAtCondition` prices from the full-condition basis; `auctionSettlement` applies 3% commission + 15,000c transport; `settledLotPriceCents` applies persisted grade/quality/refusal; `fuelLotOutletGate` refuses contaminated diesel at sale, collateral and insurance and summer grade for a winter burn request. [source-verified] |
| Scheduler/Night caller | Grade aging in `market-system.ts` Night; structure condition in `finance/structure-wear-night.ts` and events. [source-verified] |
| Persisted state | Sale removes the structure and clears housing/lay-up pointers and protected seams; lot grade/refusalReason persist; fuel contamination stamp persists. [source-verified] |
| Observation/alert | Sale result with `ignoredArgs`, `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `gainCents`/`lossCents`; refusal reasons. [source-verified] |
| Recovery action | Clear occupancy/lien then sell; remediate or dispose of contaminated fuel; repair bin before storing. [source-verified] |
| Buyer/disposal gate | As above. Caller `priceCents`/`transportCents` are echoed in `ignoredArgs`, never applied. [source-verified] |
| Ledger/NAV settlement | Balanced cash/structures/other_income/losses posting; book value equals the same condition-scaled gross. No NAV mint above basis. [source-verified] |
| Exact source symbol | `src/farmbench/tools/registry/structures.ts#structureInUse`; `src/farmbench/engine/machinery.ts#structureResaleValueAtCondition`; `fuel-pricing.ts#fuelLotOutletGate`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Structure sale and stored-product grading consume persisted truth and ignore
caller labels. Three weaker spots:

- `FUEL_LOT_EXIT_OUTLETS` names `burn` as an outlet, but `refuel` /
  `consumeDiesel` never calls `fuelLotOutletGate`; a contaminated lot could be
  burned into machines even though sale/collateral/insurance refuse it
  (F-12-06).
- No live caller produces a contaminated lot or machine stamp, so the refusal
  path is only exercisable from a pre-stamped state (F-12-06).
- The opening `grain_bin_hopper` does not resolve to the opening `grain_bin`
  asset, so bin failure and stored-product value do not share one truth for
  the default bin (F-12-04).
