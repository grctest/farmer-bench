# Findings and fixes — mineral-mix / sheep-mineral

All findings are **source-verified** from current `src/`; none is a runtime observation.
Severity ranking: Critical / High / Medium / Low.

| ID | Severity | Finding (source-verified) | Exact fix (file / symbol) | Positive regression | Negative regression |
|---|---|---|---|---|---|
| MIN-01 | Medium | `manage_livestock action=minerals` applies a copper dose directly through `applyCopperPoisoning` but never writes a `copperDoseStamps` key, unlike `feedLivestock` and `applyNightlyCopperDose`. A second same-year/same-day minerals call with the same copper lot re-applies health loss, deaths, a second vet bill and a fresh 28-day withdrawal. | In `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`, import `copperDoseStampKey`, `MAX_COPPER_DOSE_STAMPS` from `livestock-nutrition.ts`. At entry, compute `key = copperDoseStampKey(lotId, state.clock.yearIndex, state.clock.day)`; if `(herd.copperDoseStamps ?? []).includes(key)`, return a non-mutating `OK` with `alreadyDosed: true` (do not decrement inventory). In the `poisoning.poisoned` branch (after line 777), append `key` to `dosed.herd.copperDoseStamps` with `.slice(-MAX_COPPER_DOSE_STAMPS)` exactly as `registry-livestock.ts#feedLivestock` does at lines 945-951. Mirror the same key guard for the `allowHazard:true` feed path that already stamps. | Two `action=minerals` calls with the same copper lot on the same crop-year day yield exactly one dose, one vet ledger line and one withdrawal; the second call reports `alreadyDosed` and leaves inventory/ledger/herd unchanged. | A dose on the following day, or from a different lot id, still applies once, posts the vet bill, stamps the withdrawal and is reflected by `get_food_safety_status`. |
| MIN-02 | Medium | `applyCopperPoisoning` reduces `herd.valueCents` for copper deaths but posts no `livestockWriteOffEntries`. For tool-call-time doses (`mineralsFollowup`, `feedLivestock`) the value loss happens before `livestock.ts#updateLivestock` computes `livestockBookValueWrittenDownCents` from the pre-tick vs post-tick value, so the nightly write-down cannot capture it. NAV drops (`computeNav` sums `herd.valueCents`) with no matching asset write-off journal line, so books and NAV do not reconcile. | In `src/farmbench/engine/livestock-nutrition.ts`, extend `CopperPoisoningOutcome` with `valueRemovedCents` (the `herd.valueCents - valueCents` delta from lines 801-807) and return it from both branches of `applyCopperPoisoning`. In `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` and `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, post `livestockWriteOffEntries(valueRemovedCents)` through `postLedgerEntry` with memo `Copper toxicity livestock write-off: ${herdId}`, following the depopulation pattern at `registry-livestock-followups.ts` lines 627-634. For the Night path, post the same entry in `livestock-tick.ts` next to `applyNightlyCopperDose` (lines 1948-1958). | After a lethal copper dose, the write-off journal line equals the NAV drop attributable to dead head; `computeNav` and the ledger reconcile, and `get_chain_audit`/run reconciliation shows the loss. | A sheep herd dosed the copper-free `sheep-mineral` produces no write-off line and retains its full `herd.valueCents`. |
| MIN-03 | Low | Copper composition and species scope are engine-only constants in `FEED_COMPOSITION_CATALOG` (`livestock-ration.ts`, lines 330-349); `feed.json` holds price/name/notes but no composition. A catalog editor cannot change copper content or species scope without a code edit, so the product catalog is not the single authority the design doc describes (`lat.md/catalog-domains.md#Products, markets, and finance`). | Extend `src/farmbench/catalog/products.ts#ProductCatalogSchema` / `InputProduct` with an optional `composition` object (`copperMgPerKg`, `speciesScope`) for `category === 'feed'`; add those fields to `feed.json#mineral-mix` and `#sheep-mineral`; build `FEED_COMPOSITION_CATALOG` from the loaded catalog (or validate the engine map against it inside `parseProductCatalog`, line 288); and have `assessCopperPoisoning`/`feedHazardFromCatalog` read the catalog-backed profile. | Changing `copperMgPerKg` in the feed catalog changes `doseMgPerHead` and the toxicity band with no source edit; load-time validation rejects a copper-bearing SKU scoped to `sheep`. | An unknown product id still yields `poisoned:false`, `band:'none'` and no feed hazard, so no new false positive is introduced. |

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (MIN-01, MIN-02) |
| Low | 1 (MIN-03) |

## Resolved since prior audit

The following were open or hedged in earlier audits / prior report and are confirmed fixed
in **current source**. They are **source-verified** and are not re-reported as open
findings:

- **Default species gate refuses cattle mineral on sheep** — `registry-livestock.ts#feedLivestock`
  returns `PRECONDITION_FAILED` / `FEED_HAZARD_REFUSED` when `allowHazard !== true` and the
  lot is copper-hazardous for sheep (lines 726-745). The explicit `action=minerals` path
  accepts the cattle bag but assesses it (Stage 3), so it is not silently accepted.
- **Dose-based toxicity is live** — `assessCopperPoisoning` derives severity from
  `doseMgPerHead = quantityKg * copperMgPerKg / head` against
  `COPPER_TOXIC_MG_PER_HEAD = 50` (`livestock-nutrition.ts`, lines 601-606).
- **28-day withdrawal and sale block are live** — `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`,
  `withdrawalTicks = 112`, `recordTreatment` on the herd, and `livestockSaleGate`'s
  withdrawal branch via `saleGateForHerd` (`livestock-sale-gate.ts`, lines 648-666).
- **`sheep-mineral` is a clean recovery SKU** — `copperMgPerKg: 0`,
  `speciesScope: ['sheep']` (`livestock-ration.ts`, lines 344-348) and
  `recommendedProductId: 'sheep-mineral'` on a sheep + `mineral-mix` pair
  (`livestock-nutrition.ts`, line 693).
- **Catalog ids/prices are distinct** — `feed.json#mineral-mix` (200c/kg) and
  `#sheep-mineral` (240c/kg), validated by
  `catalog/products.ts#parseProductCatalog` (duplicate ids/links rejected).
- **Lot is consumed at most once** — unique `L-PO-<posting+1>` id and duplicate-lot guard
  in `input-market.ts#placeInputOrder` / `#deliverDueInputOrders` (lines 851-852,
  1073-1077); inventory decremented once in both feed handlers.
- **Closed schemas** — `registry/schema-extras.ts#schemaWithExtraArgs` sets
  `additionalProperties: false`; a caller-declared copper composition is rejected.
- **Observation and invariant coverage** — `assess_copper_risk`, `assess_mineral_status`,
  `get_food_safety_status`, `get_herd_status`, and
  `state/invariants-livestock.ts#assertLivestock` bounds on `copperDoseStamps`
  (lines 169-180).
- **Current welfare/species authorities present** —
  `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` (re-exported from `livestock-constants.ts`,
  line 8) and `calibrated-livestock.ts#normalizeCalibratedSpeciesId` (line 173); sheep
  aliases `ewe`/`ram`/`lamb` normalize through `normalizeLivestockSpeciesId`.

## Historical leads not relied upon

The prior report in this folder (dated 2026-12-16, **historical / committed-artifact**)
preserved MIN-01/02/03 IDs and seed-1 framing. Its claims were re-derived from current
source before being carried forward; the seed-1 profitability reference was not used as
evidence for the economic leg.
