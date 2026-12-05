# 3 Capital — Fully functional at source level (source-verified)

| Tool | Schema/registration | Handler → engine mutation | Ledger/NAV |
|---|---|---|---|
| `build_processing_line` order 144.2, domain field_work, phase M/A/E | `tools/registry/value-added-processing.ts:valueAddedToolEntries`; kind via `stringArgAny(kind,lineKind)`, `isProcessingLineId` else `UNKNOWN_PRODUCT` | `engine/value-added-processing.ts:buildProcessingLine` — profile undefined→`UNKNOWN_PRODUCT`; repeat kind→`ALREADY_INSTALLED` (before posting, `:551`); ≥`MAX_PROCESSING_LINES=6`→`RECORD_CAP_EXCEEDED`; cash<capital→`INSUFFICIENT_FUNDS` | `postLedgerEntry` debit equipment / credit cash (`:561`); appends StructureState resale=capitalCents, capacity kg/day ⇒ NAV-bearing |
| `build_postharvest_line` order 141, M/A/E | `tools/registry/crop-animal-expansion.ts:cropAnimalExpansionToolEntries`; `isPostharvestLineId` | `engine/postharvest.ts:buildPostharvestLine` — same ALREADY_INSTALLED / `MAX_POSTHARVEST_LINES=8` / insufficient-funds guards (`:356`); line id `POST-<year>-<n>` | debit equipment/credit cash; structure resale=capitalCents |

Profiles (engine-owned, caller price impossible — no price arg read):
PROCESSING_LINES cheese 9,000,000c/120kg/d, butter 4,500,000/180, canning
3,200,000/240, freezing 5,600,000/300, curing 6,800,000/90, bouquet/wreath/
dried_flowers (`value-added-processing.ts:54`). POSTHARVEST_LINES wash_pack
1,200,000/4000kg etc (`postharvest.ts:37`).

Unique ids: processing `VAL-<kind>-<year>-<day>-<lines+1>` — collision-safe
per kind because repeat kind is refused; postharvest `POST-<year>-<n>`.
Condition/resale: both structures condition 100, resale=capital at build;
no condition decay traced for these lines in this audit (postharvest
`conditionPct` only gates `<=0` in processHarvestLot).

Gate verdict: Exposed/Reachable/Executed/Effective/Settled ✓ at source level.
Cash prerequisite is the binding constraint for a 365-day persona (capital
3.2M–9M cents per line) — economic note in 07.
