---
lat:
  require-code-mention: true
---
# Catalog unit tests

Unit tests for catalog loading, schemas, cross-references, and realism data.

## calendar catalog

Verifies calendar catalog: loads all fixed dates and ranges with matching crop-year run days; rejects mismatched run days, duplicate IDs, and impossible dates.

Covers [[tests/unit/catalog/calendar.test.ts]] with 2 tests.

## crop catalog acceptance

Verifies crop catalog acceptance: canola planting window contains its optimal sub-window; every optimal window sits inside its planting window.

Covers [[tests/unit/catalog/crop-acceptance.test.ts]] with 6 tests.

## catalog margin and break-even indicators

Verifies catalog margin and break-even indicators: computes corn seed, nitrogen, margin, break-even and seed share; every crop has a report row and every revenue crop has a break-even yield.

Covers [[tests/unit/catalog/crop-acceptance.test.ts]] with 4 tests.

## crop catalog

Verifies crop catalog: validates all 15 explicit crop definitions and preserves special cases; rejects missing or additional schema fields.

Covers [[tests/unit/catalog/crops.test.ts]] with 3 tests.

## catalog cross-reference matrix

Verifies catalog cross-reference matrix: equipment, parcel, community, certification, sensor and variety references fail precisely; frontier catalogs reject unknown crop, parcel, animal and product references.

Covers [[tests/unit/catalog/cross-references.test.ts]] with 3 tests.

## documents catalog retrieval

Verifies documents catalog retrieval: retrieves shipped documents by id within the word-count limit; counts words with whitespace splitting.

Covers [[tests/unit/catalog/documents.test.ts]] with 5 tests.

## catalog economics

Verifies catalog economics: computes gross revenue from matching yield and price units; uses per-acre contract prices directly.

Covers [[tests/unit/catalog/economics.test.ts]] with 4 tests.

## equipment catalog

Verifies equipment catalog: loads the machine catalog and canonical starting fleet; rejects duplicate machine IDs and unknown starting machines.

Covers [[tests/unit/catalog/equipment.test.ts]] with 5 tests.

## event catalog references

Verifies event catalog references: shipped events have unique ids, valid systems, and normalized probabilities; rejects duplicate event ids.

Covers [[tests/unit/catalog/events.test.ts]] with 5 tests.

## finance catalog deadlines

Verifies finance catalog deadlines: shipped programme deadlines fall within the 1-365 calendar; rejects deadlines outside the calendar.

Covers [[tests/unit/catalog/finance.test.ts]] with 3 tests.

## grain-handling catalog

Verifies grain-handling catalog: loads provisional crop profiles with explicit provenance; rejects duplicate crop profiles and reversed ranges.

Covers [[tests/unit/catalog/grain-handling.test.ts]] with 2 tests.

## input price index dynamics

Verifies input price index dynamics: quotes scale with the published index and active shocks; quotes are monotone in the index and reject invalid indices.

Covers [[tests/unit/catalog/input-index.test.ts]] with 3 tests.

## labour catalog wage bands

Verifies labour catalog wage bands: shipped bands are positive with min <= max and unique skills; rejects max-below-min bands.

Covers [[tests/unit/catalog/labour.test.ts]] with 4 tests.

## livestock ration and commodity references

Verifies livestock ration and commodity references: every ration line resolves to a priced feed product; every animal output resolves to a sellable commodity or published service.

Covers [[tests/unit/catalog/livestock-crossrefs.test.ts]] with 4 tests.

## catalog bundle loader

Verifies catalog bundle loader: loads every catalog and returns a stable content hash; hashes independently of object key insertion order.

Covers [[tests/unit/catalog/loader.test.ts]] with 7 tests.

## market catalog channels

Verifies market catalog channels: every canonical crop has at least one sales channel with slots; rejects crops with no sale channel.

Covers [[tests/unit/catalog/markets.test.ts]] with 4 tests.

## parcel areas and soils

Verifies parcel areas and soils: starting-lease acres reconcile and total acres stay positive; every parcel publishes rent or purchase terms.

Covers [[tests/unit/catalog/parcels-areas.test.ts]] with 2 tests.

## parcel catalog

Verifies parcel catalog: loads the base listings and the canonical starting lease; rejects duplicate parcel IDs.

Covers [[tests/unit/catalog/parcels.test.ts]] with 5 tests.

## input product catalog

Verifies input product catalog: loads the explicitly priced products and input-index relationships; rejects category files that mix categories or disagree with their file name.

Covers [[tests/unit/catalog/products.test.ts]] with 3 tests.

## lb/bu seed-count metadata and population acceptance (A2-02)

Verifies lb/bu seed-count metadata and population acceptance (A2-02): every crop resolves a planted population inside its acceptance band; non-count rate units convert through seeds per pound and bushel weight.

Covers [[tests/unit/catalog/seed-populations.test.ts]] with 4 tests.

## source register

Verifies source register: registers unique, complete provenance rows; covers every required constant with no silent gaps.

Covers [[tests/unit/catalog/source-register.test.ts]] with 4 tests.

## provisional register

Verifies provisional register: tags every low-confidence source row with an owner and issue; rejects malformed provisional rows and mismatched bindings.

Covers [[tests/unit/catalog/source-register.test.ts]] with 2 tests.

## validateCatalogValue

Verifies validateCatalogValue: returns the typed value when the schema matches; throws a catchable FarmBenchValidationError on mismatch.

Covers [[tests/unit/catalog/validate.test.ts]] with 3 tests.
