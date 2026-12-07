# Stage 2 — Label table

Every catalog crop-protection SKU must have coherent rate, crop, stage, buffer, pollinator, re-entry, plant-back and resistance data, and descriptive catalog notes must not override engine rules.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_crop_protection_label` publishes the table (`w3-read-tools.ts:240-246`) |
| Reachable | Pass | phase `*`; optional product scope |
| Executed | Pass | engine table is the single source (`application-constraints.ts:696-769`) |
| Effective | Partial | units are ambiguous: catalog/tool rates are **L/ac**, label interface names are **lb/ac** (`application-constraints.ts:219-222`, `:264-265`) |
| Observable | Pass | each row echoes `productLabel` from `protectionProductLabel` |
| Settled | n/a | read-only |
| Repeatable | Pass | deterministic constants |

## Per-stage trace

- **Tool / schema:** `get_crop_protection_label`.
- **Registration / availability:** `w3ReadToolEntries`.
- **Handler:** `cropProtectionLabelTool`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** none.
- **Observation / alert:** `basis: 'provisional engine label magnitudes'`; `enablingTool: spray_field`.
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS]]`, `[[src/farmbench/catalog/data/products/crop_protection.json]]`.
- **Evidence class:** source-verified (catalog + engine).

## Coverage check

- Catalog crop-protection products: 5 (`herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`, `fungicide-blight`) in `src/farmbench/catalog/data/products/crop_protection.json:4-55`.
- Engine labels: the same 5 ids in `CROP_PROTECTION_LABELS` (`application-constraints.ts:696-769`). No orphan SKU and no orphan label. `CROP_PROTECTION_LABELS_BY_CROP` only indexes products that declare `crops` (currently potato via `fungicide-blight`).

## Incoherences (see findings L-C, L-D)

- Catalog prices are per **L** and the tool's `rate_l_ac` is L/ac; the engine's `ProductLabel.maxRateLbPerAcre` and `ApplicationConditions.rateLbPerAcre` are named lb/ac but are fed the raw L/ac number (`work-order-label-checks.ts:177`, `:488`). Arithmetic is internally consistent today only because both sides use the same number.
- Catalog `notes` quote different rates and certification needs than the engine table (e.g. `herbicide-broadleaf` note: 1.5 L/ac and `sprayer_applicator` required; engine: 2.5 L/ac and not `restrictedUse`). Notes are not consumed by any gate, so they cannot override rules, but they mislead an agent reading the catalog.
- `fungicide-blight` declares `crops: ['potato']`; the other four declare no crop scope, so `cropLabeledForProduct` passes for any crop (`application-constraints.ts:394-401`).

**Stage verdict: Partially functional.**
