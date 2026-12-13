# Stage 3 - Enrollment (`eco-biodiversity`)

Whether enrollment persists one record per field and season with the published
400c/acre fee and the program's term, and whether duplicates or expired
attempts fail safely. Evidence setup: seed 42, ruleset `standard`, opening
scenario "standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tools | `enroll_ecosystem_market` (`ecosystem_markets`, `*`), `enroll_ecosystem_market_season` (`programs`, `M/A/E`) | `advanced-systems.ts:1917-2047`; `registry/programs.ts:1508-1687` | source-verified |
| Registration | one entry each | `registry.ts:855` | source-verified |
| Fee | 400c/acre: 40 acres = 16,000c | `ecosystem-markets.ts#ecosystemRegistryFeeCents` (`:121-126`) | source-verified |
| Fee cash gate | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | `advanced-systems.ts:2000-2012`; `registry/programs.ts:1631-1642` | source-verified |
| Term on the catalog tool | 5 years, `endsYearIndex = start + 5` | `ecosystem-markets.ts:163-190` | source-verified |
| Term on the season tool | **1 year** (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) | `ecosystem-markets.ts:36`, `:68-75`, `:409-416` | source-verified |
| Permanence on the season tool | `min(5, 1) = 1` year | `ecosystem-markets.ts:189` | source-verified |
| Duplicate guard | season tool only (`ALREADY_ENROLLED`) | `registry/programs.ts:1567-1584` | source-verified |
| Stacking guard | season tool only (`PROGRAM_CONFLICT`) | `registry/programs.ts:1585-1601` | source-verified |
| Record-id guard | season tool only | `registry/programs.ts:1552-1566` | source-verified |
| Expired records | not active; a new year can re-enroll | `ecosystem-markets.ts:278-285`, `:624-659` | source-verified |
| Invariant | unique ids, known field, ordered dates, bounded credits | `invariants-advanced-systems.ts#assertEcosystemRecord` (`:927-975`) | source-verified |

## Trace

Both tools validate field and practice evidence, build the record, charge the
fee, and append it. The season tool shortens the 5-year catalog contract to
1 year, and thereby `permanenceYears` to 1, so an agent using the in-horizon
tool never experiences the entity's five-year commitment (EB-03). The
catalog-term tool records the real term but settles only in a later year.

The season tool refuses duplicates, same-field-year stacking and reused record
ids; the catalog tool has none of these guards (EB-08).

Expired attempts are safe: expired records are not active, so a new season can
enroll again.

## Gate classification

- **Exposed: pass** - both tools registered once.
- **Reachable: pass** - fee is small against opening cash.
- **Executed: pass** - real mutation and fee posting.
- **Effective: partial** - term and permanence overridden on the season path.
- **Observable: partial** - generic invariant error on the catalog tool's id collision.
