# Stage 5 — Harvest

## Intent

Harvest, extraction, grading, storage, forage reporting, and standing must turn colony honey into a correctly graded, traceable lot with real capacity and labor settlement. Design references: [[enterprise-economics#Enterprise economics#Apiary quality]], [[tool-domains#Tool domains#Bee and apiary actions]], [[compliance-trade#Compliance and trade integrity#Food safety]], and [[scheduler#Work scheduling#Capacity]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Works | `harvest`, `grade`/`honey_grade`, `extraction`/`extraction_plan`, `storage`/`dry_storage`, `forage`/`forage_report`, and `standing`/`buyer_standing` are routed. |
| Reachable | Works | Seed-1 probes reached every action; harvest correctly rejected outside Evening. |
| Functional mutation | Partial | Harvest and storage mutate; extraction mutates destructively without a lot; grade/forage are reads. |
| Discovery | Partial | `quantityKg`, storage parameters, aliases, and read-only actions are not described per action. |
| Prerequisites | Partial | Evening, honey, withdrawal, catalog, cash, and capacity are checked; caller quality/storage assumptions can bypass state-derived quality. |
| Capacity | Works for harvest | `HONEY_EXTRACTION_KG_PER_WORKER_DAY=200`; default line 200 kg and store 500 kg; upkeep raises per-colony ceilings. |
| State mutation | Works, with integrity defects | Lot, colony honey/grade, inventory value, ledger, chain audit, and storage fields mutate. |
| Night settlement | Partial | Colony storage climate/quality advances nightly; honey lots do not automatically accrue carryover cost. |
| Economics | Broken | Grade is applied twice at sale, untraceable lots draw fines, and oversupply discounts never reach normal honey sale. |
| 365-day feasibility | Fails | Both full-year runs harvested only `processing` honey and ended unprofitable. |

## Harvest

`harvestApiaryHoney` at `src/farmbench/tools/livestock/registry-apiary-harvest.ts:31` is the primary lot-minting path. It:

1. requires Evening;
2. excludes colonies in active pollination windows;
3. rejects any harvestable colony inside treatment withdrawal;
4. resolves the `honey_extracted` catalog product;
5. aggregates extraction/storage capacity and computes harvestable kg;
6. converts to whole pounds and base catalog value;
7. grades each entry and its storage quality;
8. charges extraction labor;
9. removes honey proportionally from colonies;
10. appends a `honey_extracted` inventory lot and chain-audit rows.

Runtime day-241 harvest returned an 11 lb lot and charged 1,800¢ extraction labor. The lot path is real and does not depend on a crop field or dairy/beef herd.

### Capacity

`harvestCapacity` (`apiary-quality.ts:763`) caps harvest at the lower of honey, extraction, and storage capacity. Unbooked colonies share one default 200 kg line and 500 kg store; booked colonies sum their seam capacities. `stand_upkeep` raises those capacities.

The existing test `tests/unit/engine/apiary-hive-management.test.ts:230` explicitly expects `CAPACITY_EXCEEDED` with a partial harvest. The handler does mint the lot and charge labor, but the dispatcher classifies the result as rejected.

### HF-27 — partial mutation is returned as a rejection

`registry-apiary-harvest.ts:347` returns `CAPACITY_EXCEEDED` after committing a partial lot. An agent can reasonably retry and pay extraction labor again on the remaining honey. **Exact fix:** return a successful partial status (`PARTIAL_FILL` or a dedicated `HARVEST_PARTIAL`) with `capacityBound:true`, or split accepted quantity from rejected remainder explicitly. Update the existing capacity test to assert the envelope semantics.

## Grade and caller quality

`manageBeesGrade` (`registry-livestock-bees-actions.ts:1166`) is a state-derived read and reports caller quality fields as rejected. `honeyGrade` (`apiary-quality.ts:123`) grades moisture, purity, crystallization, residue, and smoke; `honeyGradeFromHiveState` (`:596`) derives purity penalties from colony health.

### HF-21 — harvest accepts caller quality overrides

Despite the read-only grading path, `harvestApiaryHoney` accepts caller `moisturePct`, `floralPurityPct`, `crystallized`, `residueViolation`-equivalent colony state, `smokeTaintPct`, `tempC`, `humidityPct`, and `days` at `registry-apiary-harvest.ts:168`–`:213`.

Focused runtime proof:

- before harvest: `honeyGrade:'processing'`, `smokeTaintPct:100`, `honeyFloralPurityPct:80`;
- caller passed moisture 0, purity 100, smoke 0, temp 15°C, humidity 50%, days 0;
- result: **grade A**, 1 lb, value 500¢;
- colony state was rewritten to moisture 0 / purity 100 / grade A.

**Exact fix:** remove caller quality arguments from harvest. Derive moisture, purity, crystallization, smoke, residue, and storage quality exclusively from persisted colony/lot state. If physical measurements are desired, add a paid sampling tool that writes measured evidence, not caller labels.

### HF-24 — smoke and floral purity lock permanently

`settleApiaryWinterAndStorage` initializes `honeyFloralPurityPct` once at `bees-winter-storage.ts:115` and then retains it forever. A colony first ticked outside bloom starts at 80 and cannot recover during later blooms. `smokeTaintPct` only accumulates at `:87`; it never decays or resets per honey flow. Storage climate is a colony-wide rolling average, not lot-specific.

Runtime full-year: every colony reached `smokeTaintPct:100`, purity 80, and `processing`. The storage action cannot reduce smoke, even though the alert recommends it. **Exact fix:** track quality per nectar flow/harvest lot, update purity with bloom/forage history, and apply bounded smoke decay/reset after extraction. Store temperature/humidity on the lot rather than the colony's all-season average.

## Extraction

`manageBeesExtraction` (`registry-livestock-bees-actions.ts:1207`) computes labor from `quantityKg`, posts labor/cash, and proportionally reduces colony honey.

### HF-8 — extraction destroys honey without creating inventory

Runtime `extraction {quantityKg:1}` reduced total colony honey from 6.19 kg to 5.19 kg, charged 1,800¢, and produced **no `honey_extracted` lot**. It also ignores `harvestCapacity` and storage limits. This is not a harmless advisory; it is a destructive duplicate of harvest.

**Exact fix:** either remove the mutating extraction route and make `extraction_plan` a read-only labor/capacity quote, or have extraction mint a properly graded, traceable lot and share the harvest settlement pipeline. Enforce capacity in both cases.

`grade` and `forage` return the original state. They are legitimate reads, but the registry does not mark them `readOnly`, so the provider surface presents them as mutations. Include them in the HF-1 action schema with `readOnly` semantics.

## Storage and oversupply

`manageBeesStorage` (`registry-livestock-bees-storage.ts:16`) writes caller storage climate, revalues honey lots, and charges `honeyStorageEconomics().oversupply.storageCostCents`.

### HF-9 — oversupply discount is dead; carryover is caller-selected

`honeyStorageEconomics` (`registry-apiary-upkeep.ts:278`) uses caller `unsoldLb`, `channelCapLb`, `priceCentsPerLb`, `storageBookedLb`, and `weeksCarried`. It does not derive unsold quantity from inventory. Runtime input claimed 1,000 unsold lb for an 11 lb lot and charged 3,000¢.

`resolveHoneyOversupply` computes `HONEY_OVERSUPPLY_DISCOUNT_SHARE=0.25`, but `withHoneyOversupplyOnLot` has no production caller. Normal `sell_product` does not apply `honeyOversupplyDiscountForSale`; only specialty settlement references it, and honey has no specialty market price path. There is no automatic weekly carryover accrual.

**Exact fix:** derive carryover from real unsold lots and elapsed storage time; persist `honeyOversupplyDiscountCents`, `honeyOversupplyDiscountedLb`, and `honeyCarryoverCostCents` on the lot; post storage at Night and discount at every honey sale. Do not accept caller price/quantity assumptions.

## Forage and standing

`manageBeesForage` (`registry-livestock-bees-actions.ts:1291`) returns live weather, bloom-field links, forage index, and geography factor. Caller weather/bloom overrides are accepted, so it is an advisory scenario read, not ground truth. It should be marked read-only and default to state/weather-derived values.

`manageBeesStanding` (`:1374`) rejects preferred caller upgrades. It can persist a worse caller band, but the apiary tick and sale re-derive authoritative standing. HF-10 is FIXED for price/cap upgrades; booking-only standing is a Stage 4 defect.

## Traceability and food safety

Harvest records apiary chain-audit rows but does not put an origin/harvest report on the inventory lot. `traceabilityComplete` (`food-safety.ts:182`) therefore returns false. Runtime sale responses reported `lotId:'UNTRACEABLE'`; the full-year runs incurred 130,000¢ and 377,500¢ in foreign-matter fines. This is HF-23 in Stage 6/findings.

## Verdict

Harvest is **reachable and creates real lots**, but the stage is not trustworthy. Caller quality can upgrade honey, extraction destroys product, smoke/purity lock quality, oversupply is advisory, and partial capacity is encoded as failure. These defects directly explain the unprofitable seed-1 years.
