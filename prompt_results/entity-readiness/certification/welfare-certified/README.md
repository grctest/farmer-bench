# Welfare-certified (`welfare_certified`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-03-welfare-certified.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

Original verdict: **Partially functional** - the certification pipeline is real, but the livestock-product side of the outlet and reputation path was not fully verified in this session.

-> Enhanced verdict: **Partially functional** - the pipeline is real and `recordWelfareReputation` is live, but WF-F01 is now confirmed from source: livestock product sales can never earn this crop-keyed welfare premium (and a livestock-only farm cannot enrol), so the certification's stated livestock purpose is dead on the sale side. NEW-01 additionally shows the premium is prorated by `acres / saleUnits`.

Catalog: 0 transition years, 8% premium, 1,500c/acre, 1 record, 20% audit, 6 crop ids (corn, oats, barley, sorghum, alfalfa, cover_mix) (`src/farmbench/catalog/data/certifications/certifications.json:62-74`). `recordWelfareReputation` is live from the processing sale path (`src/farmbench/tools/registry/markets.ts:1790-1798`; `src/farmbench/engine/reputation.ts:403-417`).

**Enhancement pass:** confirmed/corrected/invalidated/new = 0/1/0/1. Source-only re-verification; runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row above; 0 transition years means in-year reachable (`certificationUnreachableThisRun` false) |
| 2 | Enrolment | Partially functional (WF-F01) | `createCertificationApplication` charges the fee; welfare gate requires herds meeting the welfare standard (`src/farmbench/engine/certifications.ts:393-401`), but `hasCommodity` also requires acreage of one of the 6 feed crops (`:383-392, 446-451`), so a livestock-only farm is refused |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium; `recordCertificationPractice` logs corroborated evidence |
| 4 | Sale resolution | Partially functional (WF-F01, NEW-01) | livestock sale passes an animal product id to a crop-gated check; the paid premium is prorated (see findings) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate; welfare reputation recorded at processing sale (`src/farmbench/tools/registry/markets.ts:1790-1798`) |
| 6 | Observation/alerts | Fully functional | status and days-remaining reads |
| 7 | Failure modes | Fully functional | specific paths |
| 8 | Profit/invariants | Not established | needs a run; WF-F01 and NEW-01 make the premium economics doubtful |

## Findings

### WF-F01 (Medium -> High, unverified -> source-verified) - Livestock outlet coverage unverified

- Where: `src/farmbench/engine/certifications.ts#resolveCertificationSale` filters by `certificationCoversCrop(definition, cropId)`; the welfare cert lists only field crops.
- Impact: if livestock product sales do not supply a matching crop id, the 8% welfare premium cannot be earned on the livestock products it is meant to certify. If they do, the crop list is just a proxy.
- Fix (if confirmed): match welfare certification against product/species rather than crop id.
- Positive regression: a certified welfare lamb/beef sale earns the premium.
- Negative regression: an uncertified sale earns nothing.
- Fix assessment after re-verification: **Needs improvement** - the target is right (sale matching is the dead gate) but it is incomplete: the enrolment `hasCommodity` gate (`src/farmbench/engine/certifications.ts:383-392, 446-451`) also needs a welfare/species basis, and the paid rate is additionally prorated (NEW-01). Doing only the sale fix would let a farm with herds + feed acres earn welfare premium on livestock, while a herd-only farm still cannot enrol.

Re-verified: `src/farmbench/tools/livestock/registry-livestock-sales.ts:800-808` calls `resolveCertificationSale({ cropId: productId, saleUnits: quantity, ... })`, where `productId` is a livestock product (`milk`, `eggs`, `honey_extracted`, `meat-chicken`, `processed_*`; see `:464, 570, 600, 616`). `certificationCoversCrop` is literal list membership with no species or product mapping (`src/farmbench/engine/certifications.ts:184-191`), and the welfare `crop_ids` are corn/oats/barley/sorghum/alfalfa/cover_mix (`src/farmbench/catalog/data/certifications/certifications.json:71`). The premium multiplier reaches livestock revenue only if that check passed (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109, 1448`). Answer to the original open question: livestock products do **not** supply a matching crop id, so the premium is unreachable for them; it is paid only on sales of the six feed crops. Enrolment has the mirror problem: `hasCommodity` requires acreage/stand/history of those crops (`src/farmbench/engine/certifications.ts:383-392, 446-451`), so a herd-only operation is refused. Severity raised to High (advertised capability dead) because the certification is defined as an animal-welfare status tied to processor reputation (`prompts/plan-prompt/certification-03-welfare-certified.md`) and no livestock outlet can pay it.

### NEW-01 (High, source-verified) - Premium is prorated by a dimensional mismatch

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:258-262`) computes `premium_pct * min(1, application.acres / saleUnits)`; `resolveCertificationSale` passes it through (`:1041-1056`) and publishes `prorationBasis` (`:1007-1011`). Outlets pass sale quantity as `saleUnits` (e.g. `src/farmbench/tools/registry/markets-tool-sell-spot.ts:394`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:806`).
- Why: acres are divided by bushels, pounds, gallons or head. With 160 enrolled acres and a 5,000-bu corn sale the 8% premium becomes `8% * 160/5000 = 0.256%`; only sales of at most 160 units pay the full 8%, so splitting lots restores the rate while normal sales lose over 96% of it. The fee is not prorated (1,500c/acre x 160 = 240,000c), so at an assumed 450c/bu a 5,000-bu sale pays 5,760c of premium instead of 180,000c (arithmetic example; price assumed, not probed).
- Fix: make the proration basis dimensionally coherent in `certificationPremiumPct` (one owner): the enrolled share of cropped acres (unitless), or expected production (`acres * yield`) versus `saleUnits`, or drop proration and cap at the enrolled-acre share. Do not fix per outlet.
- Positive regression: 160 certified acres selling 5,000 bu of an eligible crop pays the published 8% (or documented acreage share) identically at every outlet.
- Negative regression: uncertified, suspended or record-incomplete claims pay 0; a 1-acre enrolment selling 5,000 bu does not receive the full 8%.
- Collision: shared with every certification entity; see `prompt_results/_synthesis/02-cross-report-conflicts.md` item 5. Canonical IDs: `certification/organic-transitional#NEW-01`, `certification/pollinator-friendly#NEW-01`.

Method: [verification.md](verification.md).
