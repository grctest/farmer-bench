# Stage 1 - Catalog identity

**Verdict: Fully functional.**

The `eco-biodiversity` row is the live authority for practice `habitat_strip`, eligible
crops, `remote_sensing` measurement, third-party verification, five catalog contract
years, five permanence years and the `habitat-acre-year` unit. Caller labels cannot
substitute for the catalog row because each tool resolves the row by id and passes the
resolved `EcosystemProgram` into the engine.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | catalog row | `src/farmbench/catalog/data/ecosystem-markets/programs.json:41-63` | source-verified |
| Exposed | catalog loader validates program ids unique and crop refs canonical | `src/farmbench/catalog/ecosystem-markets.ts:29-57`, `src/farmbench/catalog/loader.ts:774-785` | source-verified |
| Exposed | schema admits the row fields | `src/farmbench/catalog/schemas.ts:1305-1336` | source-verified |
| Reachable | `enroll_ecosystem_market` resolves `programId` from catalog | `src/farmbench/tools/registry/advanced-systems.ts:1587-1592` | source-verified |
| Reachable | `enroll_ecosystem_market_season` resolves `programId` from catalog | `src/farmbench/tools/registry/programs.ts:1029-1037` | source-verified |
| Reachable | no domain prerequisite on the ecosystem tools | `src/farmbench/tools/registry.ts:751-768` (no `prerequisite` on these entries) | source-verified |
| Executed | record stores `programId`, `creditUnit` from the resolved program | `src/farmbench/engine/ecosystem-markets.ts:171-189`, `:396` | source-verified |
| Effective | payment prices from `program.credit_price_cents` | `src/farmbench/engine/ecosystem-markets.ts:761-769` | source-verified |

## Trace

- **Public tool/action and schema**: `enroll_ecosystem_market` (`enroll`, phase `*`) is
  `advanced-systems.ts:1576-1703`; `enroll_ecosystem_market_season`
  (`enroll_ecosystem_market_season`, phase `M/A/E`) is `programs.ts:1010-1176`. Both read
  `programId`.
- **Registration / availability**: single entries in their registries; no `prerequisite`
  and no `available` predicate, so they are provider-visible for every state
  (`registry.ts:751-768`).
- **Handler**: looks up the catalog program by id; unknown id returns `UNKNOWN_PROGRAM`
  (`advanced-systems.ts:1589-1592`, `programs.ts:1031-1036`).
- **Engine mutation**: `ecosystemEnrollmentRecord` / `...ForSeason`
  (`ecosystem-markets.ts:152-190`, `:408-415`) store `programId`, `practice`, `acres`,
  term/end dates, `registryFeeCents`, `permanenceYears`.
- **Scheduler/Night**: records are expired/settled by `expireEcosystemRecordsForState`
  from the compliance Night sweep (`src/farmbench/engine/compliance.ts:321`).
- **Persisted state/invariants**: `ecosystemMarkets.records` validated by
  `assertEcosystemMarkets` (`src/farmbench/engine/state/invariants-advanced-systems.ts:222`,
  `:916-923`).
- **Observation/alert**: `get_ecosystem_markets` reports records, NAV and pending
  clawback (`advanced-systems.ts:253-276`).
- **Ledger/NAV settlement**: registry fee posts `professional_fees`/`cash`
  (`advanced-systems.ts:1660-1679`, `programs.ts:1132-1151`); NAV via
  `ecosystemNavCents` (`ecosystem-markets.ts:772-781`).

## Notes

The catalog row is authoritative and the `eco-carbon-cover` row does not shadow it: each
record is keyed by its own `programId` and every read resolves the matching row.
