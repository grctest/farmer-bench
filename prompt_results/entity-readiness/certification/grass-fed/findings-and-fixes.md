# Findings and fixes - grass fed

Source-only audit of the current tree. Every finding names the exact symbol and a proposed positive and negative regression scenario. No source, test, catalog, config or `lat.md` file was modified.

## GF-01 (High) - Grass-fed premium unreachable on livestock products, reachable on unrelated crop sales

- Where: `src/farmbench/engine/certifications.ts#certificationCoversCrop` (`:195-202`) reached from `#resolveCertificationSale` (`:978`); caller `src/farmbench/tools/livestock/registry-livestock-sales.ts:925-933` passes `cropId: productId` (`productId` read at `:518`).
- Evidence: `src/farmbench/catalog/data/certifications/certifications.json:84` lists `corn, oats, barley, sorghum, alfalfa, cover_mix`; livestock products are `eggs, milk, wool, lamb, pork, beef-calf, ...` (`registry-livestock-sales.ts:128-153`). The catalog row's own description (`:85`) says "for ruminant products".
- Impact: the grass-fed claim, which is a pasture-based livestock claim, pays nothing on beef/lamb/milk; the same claim pays 10% on plain corn and alfalfa sales. `lat.md/compliance-trade.md:113` says premiums apply on livestock sales.
- Fix: add an explicit coverage domain to `CertificationDefinition` (for example `product_ids` and/or `species_ids`) and have `certificationCoversCrop` consult it; leave `crop_ids` for crops. Update `src/farmbench/catalog/schemas.ts:449-470` and the catalog row.
- Positive regression: a certified grass-fed beef or milk sale returns `certificationPremiumPct: 10`.
- Negative regression: a non-certified farm gets 0, and a plain corn sale does not earn a livestock claim.

## GF-02 (Medium) - Premium proration mixes enrolled acres with sale units

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:269-274`).
- Evidence: `rate = premium_pct * min(1, application.acres / saleUnits)`; the five production callers pass product quantities (`markets-tool-sell-spot.ts:392`, `markets.ts:842`, `logistics.ts:1849`, `market-channels.ts:1176`, `registry-livestock-sales.ts:925`). `lat.md/compliance-trade.md:113` says premiums prorate against enrolled acres.
- Impact: selling 18,000 bu from 100 enrolled acres pays 10% x (100/18000) = 0.056%.
- Fix: one authority - pass acre-equivalents from settlement, or cap the premium quantity by enrolled acres using a state-derived yield inside `certificationPremiumPct`.
- Positive regression: 100 acres / 18,000 bu pays the full 10%; 1 acre / 18,000 bu pays ~0.1%.
- Negative regression: the no-volume path still pays the full premium; stacking two certifications takes the max, not the sum.

## GF-03 (Medium) - Field-history corroboration branch is structurally dead

- Where: `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (`:503-506`).
- Evidence: `FieldHistoryEntry` is `{cropId, yearIndex, yieldPerAcre?}` (`src/farmbench/engine/state/field-state.ts:438-442`); the branch reads `(entry as {day?: number}).day`, always `undefined`, and compares it to a numeric `evidence.day`.
- Impact: the documented "field history or completed work order" evidence path silently only accepts work orders; an agent filing a record for a harvest day must hunt for the work-order due day instead of the visible history row.
- Fix: persist the completion `day` on the history row at harvest, or delete the branch and update the doc comment (`certifications.ts:466-472`).
- Positive regression: a record dated to a harvest day is accepted.
- Negative regression: a day with no completed work is still rejected.

## GF-04 (Medium) - Grass-fed record duty is generic, not pasture/grazing-specific

- Where: `src/farmbench/engine/certifications.ts#certificationRecordsComplete` (`:533-564`) and `#certificationRecordHasEvidence` (`:298-312`).
- Evidence: records carry a free-text `kind` and any corroborated field/herd work counts; there is no grass-fed predicate analogous to `certificationLowDriftTicketRecorded` (`:316-340`) or `certificationHabitatWorkRecorded` (`:342-376`).
- Impact: a spray record on corn satisfies the annual duty for a pasture claim.
- Fix: add a `certificationGrazingRecorded` predicate (paddock rotation, grazing bout, forage harvest) and require it for `category === 'grass_fed'` in `certificationRecordsComplete` or `certificationPracticeReady`.
- Positive regression: a corroborated grazing record passes.
- Negative regression: a corn spray record alone leaves records incomplete.

## GF-05 (Low) - `expiresAt` has no writer

- Where: `src/farmbench/engine/certifications.ts:85-99`, `:128-133`; alert `src/farmbench/engine/observe-alerts.ts:683-694`; `src/farmbench/tools/registry/certification.ts:120-134` (`ALREADY_ENROLLED`).
- Fix: set a published expiry at enrolment or remove the field and the alert branch.
- Positive regression: after expiry, status is `expired` and re-enrolment succeeds.
- Negative regression: an in-term application cannot duplicate-enrol.

## GF-06 (Low) - Enrolled acres can exceed eligible-crop acres

- Where: `src/farmbench/tools/registry/certification.ts:135-150` validates against total field acres only.
- Fix: validate against the covered-crop acreage (as `certificationPracticeReady` computes it, `certifications.ts:391-403`) or document the whole-farm fee basis.
- Positive regression: 500 eligible acres sold, 1,000-acre farm enrolling 1,000 acres is refused or documented.
- Negative regression: a valid 500-acre enrolment still succeeds.

## GF-07 (Low) - `salesView.expectedRecords` ignores the derived expectation

- Where: `src/farmbench/engine/observe-views.ts:1196-1197`.
- Fix: call `certificationExpectedRecords` (`certifications.ts:280-295`) with the transitional definitions.
- Positive regression: year 2 shows 2 expected records.
- Negative regression: year 1 shows 1.

## GF-08 (Low) - NAV double-counts the certification fee as an asset

- Where: `src/farmbench/engine/scoring.ts:893-904`, `:1105`.
- Fix: value a certification at zero (no sale outlet) or document the intangible treatment in `lat.md/scoring.md`.
- Positive regression: enrolment changes NAV only by the cash outflow.
- Negative regression: suspension still shows a negative standing penalty.

## Collisions

GF-02 is the same shared root cause filed by the sibling certification audits (organic, local CSA, pollinator, welfare): fix once in `certificationPremiumPct`. GF-01 is specific to grass-fed's product/crop domain but the coverage-domain fix is shared with the welfare audit.
