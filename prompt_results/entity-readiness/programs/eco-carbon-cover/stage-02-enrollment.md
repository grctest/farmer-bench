# Stage 2 - Enrollment (`eco-carbon-cover`)

Whether enrollment persists one record per field and season with the published
fee and short-term contract, and whether duplicate or expired attempts fail
safely. Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tools | `enroll_ecosystem_market` (`ecosystem_markets`, phase `*`), `enroll_ecosystem_market_season` (`programs`, phase `M/A/E`) | `advanced-systems.ts:1917-2047`; `registry/programs.ts:1508-1687` | source-verified |
| Registration | one entry each; duplicate names rejected | `registry.ts:855` | source-verified |
| Availability predicate | phase-only for both | `registry.ts:955-985` | source-verified |
| Season record factory | `ecosystemEnrollmentRecordForSeason` fixes `contractYears = 1` | `ecosystem-markets.ts:409-416`, `:68-75` | source-verified |
| Term persisted | `contractYears`, `termYears`, `endsYearIndex/endsDay` | `ecosystem-markets.ts:163-190` | source-verified |
| Fee | `round(registry_fee_cents_per_acre * acres)` = 350c/acre for this program | `ecosystem-markets.ts:121-126`, `:188` | source-verified |
| Fee cash gate | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | `advanced-systems.ts:2000-2012`; `registry/programs.ts:1631-1642` | source-verified |
| Fee ledger | debit `professional_fees` / credit `cash` | `advanced-systems.ts:2013-2035`; `registry/programs.ts:1643-1662` | source-verified |
| Duplicate guard | season tool only: `ALREADY_ENROLLED` | `registry/programs.ts:1567-1584`; `ecosystem-markets.ts#ecosystemEnrollmentDuplicate` (`:302-315`) | source-verified |
| Stacking guard | season tool only: `PROGRAM_CONFLICT` | `registry/programs.ts:1585-1601`; `ecosystem-markets.ts#ecosystemStackingConflict` (`:288-299`) | source-verified |
| Record id guard | season tool only: `VALIDATION_ERROR` on an existing id | `registry/programs.ts:1552-1566` | source-verified |
| Catalog tool guards | none of the three above | `advanced-systems.ts:1938-2047` | source-verified |
| Invariant | duplicate record ids rejected; field must exist; bounded array | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemRecord` (`:927-975`) | source-verified |
| Expired records | not "active", so a new year can re-enroll | `ecosystem-markets.ts:278-285`, `:624-659` | source-verified |

## Trace

Both enrollment tools validate field/practice evidence through
`ecosystemFieldPracticeEligible` (field exists, acres within the field, required
operations-log actions filed by the agent), build the record, charge the
registry fee, and append it to `state.ecosystemMarkets.records`.

The season tool additionally refuses a duplicate program/field/year, a stacking
conflict on the same field-year, and a caller-supplied record id that already
exists. The catalog-term tool does none of these checks: two `enroll_ecosystem_market`
calls on the same field and year both succeed, both charge the fee, and create
two active records. A caller-supplied duplicate record id is only caught later
by the state invariant, which makes the dispatcher reject the whole call with a
generic `VALIDATION_ERROR` / `INVARIANT_VIOLATION` rather than a specific
`record id already exists` (EC-03).

Expired records are not active, so re-enrollment in a new year is allowed, as
intended.

## Gate classification

- **Exposed: pass** - both tools registered once with closed schemas.
- **Reachable: pass** - fee (14,000c for 40 acres) is far below opening cash.
- **Executed: pass** - real state mutation and fee posting.
- **Effective: partial** - the catalog-term tool lacks the guards the season
  tool has.
- **Observable: partial** - duplicate failures are generic invariant errors.
