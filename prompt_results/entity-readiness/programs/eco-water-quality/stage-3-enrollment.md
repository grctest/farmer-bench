# Stage 3: Enrollment — `eco-water-quality`

Verdict: **Partially functional** · Evidence class: **source-verified** (runtime not re-probed).

The question: does enrollment persist one enrollment per field and season with the published 250c/acre fee and a three-year term, with duplicates and expired attempts failing safely?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol | Class |
|---|---|---|---|---|
| Exposed — two entry points | Pass (asymmetry) | `enroll_ecosystem_market` (advanced, order 123, phase `*`) and `enroll_ecosystem_market_season` (programs, order 24.4, phase `M/A/E`) | `advanced-systems.ts:2043-2193`; `programs.ts:1512-1711` | source-verified |
| Reachable | Pass | Program from catalog by `programId`; field, practice, acres, fee vs cash checked; no `prerequisite` domain; season path additionally requires full filed-practice eligibility | `advanced-systems.ts:2054-2144`; `programs.ts:1531-1662` | source-verified |
| Executed — record + fee | Pass | Both build a record and post a balanced `professional_fees`/`cash` entry for `250 × acres` | `ecosystem-markets.ts:188-226`; `advanced-systems.ts:2145-2164`; `programs.ts:1663-1682` | source-verified |
| Effective — term | **Fail (F-01)** | `ecosystemEnrollmentRecord` stores `permanenceYears = min(program.permanence_years, contractYears)`; season path forces `contractYears = 1`, so the program's 3-year permanence becomes 1 | `ecosystem-markets.ts:199-225, :521-529`; `programs.ts:1539, :1627-1643` | source-verified |
| Effective — one per field-season | **Fail (F-02)** | Season path calls `ecosystemEnrollmentDuplicate` + `ecosystemStackingConflict`; advanced path calls neither and will append a second active record on the same field-year | `programs.ts:1588-1622`; `advanced-systems.ts:2087, :2173-2179` | source-verified |
| Reproducible guard — duplicate id | Pass | Both paths use `allocateEcosystemRecordId` (engine high-water mark); caller `recordId` is ignored/echoed; invariant rejects duplicate ids | `ecosystem-markets.ts:45-69`; `advanced-systems.ts:2105-2109, :2186-2188`; `programs.ts:1574-1587, :1623-1624`; `invariants-advanced-systems.ts:1045` | source-verified |
| Observable | Pass | `OK` returns the record, `feeCents`, `contractYears` (season) and `ignoredArgs: ['recordId']` when a caller id was supplied | `advanced-systems.ts:2181-2189`; `programs.ts:1699-1707` | source-verified |
| Settled | Pass | One fee posting per successful enrollment; `cash` re-derived from the ledger | `advanced-systems.ts:2145-2171`; `programs.ts:1663-1690` | source-verified |
| Expired attempts | Pass (N/A) | Enrollment always stamps the current clock day, so a caller cannot pass an expired start; records whose end has passed are expired only by the Night sweep | `advanced-systems.ts:2115-2116`; `programs.ts:1634-1635`; `ecosystem-markets.ts:791-826` | source-verified |
| Repeatable / economical | Partial | Advanced path can charge a fee for a claim that cannot verify (over-acreage / missing filed evidence); technical repeat is fine, economics are a projection | `advanced-systems.ts:2077-2086, :2117-2125` | source-verified |

## Complete trace

- **Public tool / action and exact schema:**
  - `enroll_ecosystem_market`: order 123, domain/action `ecosystem_markets`/`enroll`, phase `*`, description-based schema; handler reads `programId`, `fieldId`, `cropId`, `practice`, `acres`, `loggedActions`, `measurementUncertaintyPct`, `recordId`. `recordId` is echoed in `ignoredArgs` when non-empty (`advanced-systems.ts:2052-2190`).
  - `enroll_ecosystem_market_season`: order 24.4, domain `programs`, action `enroll_ecosystem_market_season`, phase `M/A/E`, `inputSchema` via `schemaWithExtraArgs` adding `recordId: string` and `measurementUncertaintyPct: number` on top of the domain schema (`programs.ts:1515-1528`; `input-schema-fallbacks.ts:526-533`).
- **Registration and availability predicate:** single registry entry per name, no placeholder/agentSafe gate, no domain prerequisite; `providerVisibleTools()` and `availableToolsForState()` admit them (phase `*` and `M/A/E` respectively) (`tools/registry.ts:962-970, :1054-1088`). Dispatcher validation normalizes aliases via `normalizeToolArgKeys` before Ajv (`runner/tool-validation.ts:252-299`).
- **Handler:** catalog `program` lookup → CRP conflict check → field/practice eligibility → duplicate/stack guards (season only) → engine-allocated id → `ecosystemEnrollmentRecord[ForSeason]` → cash check → fee posting → state replace.
- **Engine mutation:** record appended to `state.ecosystemMarkets.records`, `nextRecordSequence` advanced, `lastUpdate*Day/YearIndex` stamped; `finance.cashCents` re-derived from ledger.
- **Scheduler / Night caller:** none at enrollment. Term-end is consumed by the Night pass `expireEcosystemRecordsForState` via `sweepComplianceFilings` (`compliance.ts:316-324`).
- **Persisted state and invariants:** `contractYears`, `termYears`, `permanenceYears`, `registryFeeCents`, `endsYearIndex/Day`, `measurementUncertaintyPct` all validated at every tick (`invariants-advanced-systems.ts:1037-1094`); ids unique with a high-water mark (`:1009-1035`).
- **Observation / alert:** `get_ecosystem_markets` publishes the record; `INSUFFICIENT_FUNDS` names `borrow_operating_line` as enabling tool; duplicate/stack codes are specific (`ALREADY_ENROLLED`, `PROGRAM_CONFLICT`, `VALIDATION_ERROR`).
- **Ledger and NAV settlement:** `professional_fees` debit / `cash` credit at enrollment; NAV sees no credit asset until verification (`ecosystemCreditsNavCents`, `scoring.ts:279-300`).
- **Repeatability / economics:** the 250c/acre fee is catalog-derived (`ecosystemRegistryFeeCents`, `ecosystem-markets.ts:157-162`). Season tool's advertised 1-year contract is documented for in-season settlement, but it also collapses permanence (F-01).

## Findings

- **F-01 (High)** — in-season enrollment collapses the catalog 3-year contract **and** 3-year permanence to 1 year (`ecosystemEnrollmentRecord:225`, `ecosystemEnrollmentRecordForSeason:521-529`, `programs.ts:1539, :1627`). EW-02; still open.
- **F-02 (Medium)** — advanced enrollment omits the duplicate/stacking guards and admits over-acreage or unevidenced enrollments that still charge the fee (`advanced-systems.ts:2077-2086, :2087, :2173-2179`). EW-06 residual; still open.
- **F-03 (Medium)** — caller-declared `measurementUncertaintyPct` is persisted at enrollment and reused at verification with no soil-test floor (`advanced-systems.ts:2117-2125`; `programs.ts:1636-1642`; `ecosystem-markets.ts:492-495, :604-615`). EW-04; still open.

## Resolved since prior audit

- **Prior F-02, duplicate-id crash (resolved):** both tools now allocate ids through `allocateEcosystemRecordId`; the caller `recordId` is used only for a duplicate-id pre-check in the season tool and is otherwise echoed in `ignoredArgs`. A caller-supplied id can no longer collide and trip `assertEcosystemRecord`'s `ids.has` check.
- **Prior "expired attempts" concern (resolved by construction):** enrollment stamps the current clock, so an expired attempt cannot be constructed; expiry remains a Night-only transition with a notice.
- The published `termYears`/`ecosystemEnrollmentTermYears` pair (`ecosystem-markets.ts:27-28, :229-234`) is new since the prior audit and makes the effective term explicit, but does not itself restore the catalog permanence term (F-01).
