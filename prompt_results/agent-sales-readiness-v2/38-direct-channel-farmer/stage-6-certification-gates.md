# Stage 6 - Certification gates

Does a missing certification block the channel through the dispatcher, citing the enabling tool?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Sale gate | `src/farmbench/tools/registry/market-channels.ts:504-525` returns `CERTIFICATION_REQUIRED` | source-verified |
| Active check | `activeCertifications(...)` with catalog definitions and clock | source-verified |
| Catalog requirement | `food_hub` requires `local_csa` (`src/farmbench/catalog/data/markets/markets.json:171`) | source-verified |
| `local_csa` definition | `src/farmbench/catalog/data/certifications/certifications.json:88-109`, `transition_years: 0` | source-verified |
| Enabling tool reported | `CERTIFICATION_REQUIRED` payload carries `required`, and certification tools exist in `src/farmbench/tools/registry/certification.ts` | source-verified |
| Read-model parity | **no** - `quotes.ts:318-328` (F38-02) | source-verified |

## Trace

The handler resolves active certifications from persisted applications, the catalog definitions and the clock, and refuses when the channel's `requires_certification` id is not active. Because `local_csa` has a zero-year transition, the food-hub gate is reachable inside one season. The refusal code is specific (`CERTIFICATION_REQUIRED`), and the certification lifecycle tools (`certificationToolEntries`) are the corrective path.

## Result

Functional at settlement. The orientation read can show a stale "satisfied" gate (F38-02).
