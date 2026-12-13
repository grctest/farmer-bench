# Stage 3 - Enrollment (`eco-water-quality`)

Whether enrollment persists one record per field and season with the published
250c/acre fee and the program's term, and whether duplicates or expired
attempts fail safely. Evidence setup: seed 42, ruleset `standard`, opening
scenario "standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tools | `enroll_ecosystem_market` (`ecosystem_markets`, phase `*`), `enroll_ecosystem_market_season` (`programs`, phase `M/A/E`) | `advanced-systems.ts:1917-2047`; `registry/programs.ts:1508-1687` | source-verified |
| Registration | one entry each | `registry.ts:855` | source-verified |
| Fee | 250c/acre: 40 acres = 10,000c | `ecosystem-markets.ts#ecosystemRegistryFeeCents` (`:121-126`) | source-verified |
| Fee cash gate | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | `advanced-systems.ts:2000-2012`; `registry/programs.ts:1631-1642` | source-verified |
| Term on the catalog tool | 3 years (`contract_years`), `endsYearIndex = start + 3` | `ecosystem-markets.ts:163-190` | source-verified |
| Term on the season tool | **1 year** - `ecosystemEnrollmentRecordForSeason` overrides `contractYears` to `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` | `ecosystem-markets.ts#ecosystemShortTermProgram` (`:68-75`), `#ecosystemEnrollmentRecordForSeason` (`:409-416`), `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (`:36`) | source-verified |
| Permanence on the season tool | `min(3, 1) = 1` year | `ecosystem-markets.ts:189` | source-verified |
| Duplicate guard | season tool only (`ALREADY_ENROLLED`) | `registry/programs.ts:1567-1584` | source-verified |
| Stacking guard | season tool only (`PROGRAM_CONFLICT`) | `registry/programs.ts:1585-1601` | source-verified |
| Record-id guard | season tool only | `registry/programs.ts:1552-1566` | source-verified |
| Expired records | not active; a new year can re-enroll | `ecosystem-markets.ts:278-285`, `:624-659` | source-verified |
| Invariant | unique ids, known field, ordered dates, bounded credits | `invariants-advanced-systems.ts#assertEcosystemRecord` (`:927-975`) | source-verified |

## Trace

Both tools validate field and practice evidence, build the record, charge the
fee into `professional_fees`/`cash`, and append it to the records array. The
one-season tool is the intended in-horizon path, but it silently converts the
program's 3-year contract into a 1-year contract, and because `permanenceYears`
is `min(catalog permanence, contract years)` it also converts the 3-year
permanence into 1 year (EW-02). An agent using the season tool therefore never
experiences the entity's documented three-year term; only the catalog-term tool
does, and then settlement is multi-year.

The season tool refuses duplicates, same-field-year stacking and reused record
ids; the catalog tool has none of those guards (EW-06, and the shared defect
noted in the carbon audit).

Expired attempts are safe: an expired record is not active, so a new season can
enroll again.

## Gate classification

- **Exposed: pass** - both tools registered once.
- **Reachable: pass** - fee is trivial against opening cash.
- **Executed: pass** - real mutation and fee posting.
- **Effective: partial** - term and permanence are overridden on the season path.
- **Observable: partial** - duplicate errors are generic on the catalog tool.
