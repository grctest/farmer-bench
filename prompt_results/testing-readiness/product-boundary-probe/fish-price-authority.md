# Fish price authority

Boundary: the fish price is catalog-governed; no engine fallback may be reintroduced.

Design references: `lat.md/catalog-domains.md`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/livestock.md` (aquaculture where documented).

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `fishProvisionalPrice` (`src/farmbench/engine/animal-enterprises.ts:80-107`), used by pond settlement (`:1349`), `sellFish` (`:1553-1615`) and the fish tool (`src/farmbench/tools/registry/crop-animal-expansion.ts:719-720`). |
| Reachable | Yes | `harvest_fish_pond` / `sell_fish` tool paths. |
| Catalog authority | Present | `PROVISIONAL_REGISTER` has `fish-cents-per-lb` = `500` with limitation text (`src/farmbench/catalog/provisional.ts:827-836`); `src/farmbench/catalog/source-register.ts:1408-1419` carries the band. |
| Engine fallback | **Present** | `FISH_CENTS_PER_LB = 500` (`animal-enterprises.ts:64`) returned when the register entry is missing or non-positive (`:88-106`). |
| Public exposure | Yes | `FISH_CENTS_PER_LB` is exported from the public engine barrel (`src/farmbench/public/engine.ts:930`). |
| Clean rejection | **No** | A missing/malformed catalog entry yields `source: 'provisional'` with 500, not an error code. |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Partial | The source comment says the catalog is "the runtime authority" while also keeping the fallback "until the catalog entry lands"; the catalog entry has landed, so the fallback is now stale duplication. |

## Trace

- `fishProvisionalPrice()` looks up `PROVISIONAL_REGISTER` by `constantId`; if found and parseable/positive it returns `source: 'catalog'` (`animal-enterprises.ts:86-99`).
- Otherwise it returns `source: 'provisional'`, `centsPerLb: FISH_CENTS_PER_LB` (500) and the limitation string (`:101-106`).
- `sellFish` uses the lot's book value per pound when quantity > 0, and the catalog/provisional quote for the graded quote and empty-lot fallback (`:1590-1612`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Catalog entry present (current) | Catalog price used; source `catalog` | none | Settlement uses 500 today, identical to fallback |
| Catalog entry removed or unparseable | Silent fallback 500; source `provisional` | none | Same price today, but a catalog recalibration would be silently ignored |
| Invalid fish quantity | Refused | `INVALID_QUANTITY` | none |
| Dead fish lot | Refused | `DEAD_FISH_NOT_SALEABLE` | none |
| C-grade lot | Refused | `UNSOUND_LOT` | none |
| Insufficient inventory | Refused | `INSUFFICIENT_INVENTORY` | none |

## Result

**Leak.** The catalog is authoritative in the happy path, but the engine fallback has not been removed, and the constant is part of the public API. An agent or operator asking for "the fish price" gets a plausible 500 even if the catalog no longer governs it - the exact silent-invention failure this probe targets. See F-52-1.
