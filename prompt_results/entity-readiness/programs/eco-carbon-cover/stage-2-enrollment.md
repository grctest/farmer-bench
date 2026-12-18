# Stage 2: Enrollment

Verdict: **Partial** · Evidence class: **source-verified** · No runtime probe.

Question: does `ecosystemEnrollmentRecordForSeason` persist one enrollment per field and season with a published fee and short-term contract, and do duplicate/expired attempts fail safely?

## Complete trace

- **Public tools / exact schema and registration.** Two live outlets:
  1. `enroll_ecosystem_market` — `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`, order 123, name `:2046`, domain `ecosystem_markets`, action `enroll`, phase `'*'`, no hand-written `inputSchema` (provider keys come from `src/farmbench/tools/input-schema-fallbacks.json`: `acres`, `cropId`, `fieldId`, `measurementUncertaintyPct`, `practice`, `programId`, `recordId`, …; `loggedActions` is merged from `COMMON_TOOL_ARG_KEYS`). Included at `advanced-systems.ts:3097`.
  2. `enroll_ecosystem_market_season` — `src/farmbench/tools/registry/programs.ts#programsToolEntries`, order 24.4, name `:1515`, domain `programs`, action `enroll_ecosystem_market_season`, phase `'M/A/E'`, closed schema from `schemaWithExtraArgs('enroll_ecosystem_market_season','programs',{recordId, measurementUncertaintyPct})` (`:1521-1528`); see `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`.
  Both are admitted by `isAgentAdmitted` and `availableToolsForState` (`registry.ts:962-970`, `:1054-1088`); neither declares `prerequisite`/`placeholder`, so both are reachable from the canonical opening state. They are distinct names, so `TOOL_BY_NAME` duplicate detection does not fire — but they are **two outlets with different gates** (EC-01).
- **Availability predicates.** `advanced-systems.ts#enrollEcosystemTool`: unknown program → `UNKNOWN_PROGRAM` (`:2057-2059`); empty field → `FIELD_REQUIRED` (`:2061-2063`); field-practice check refuses only `no_field`/`unknown_field` (`:2077-2086`), returning `pendingEvidence` otherwise; CRP conflict → `PROGRAM_CONFLICT` (`:2089-2104`); fee > cash → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` (`:2135-2144`). `programs.ts#enroll_ecosystem_market_season`: additionally rejects existing caller record id (`:1575-1587`), `ALREADY_ENROLLED` via `ecosystemEnrollmentDuplicate` (`:1588-1605`), `PROGRAM_CONFLICT` via `ecosystemStackingConflict` (`:1606-1622`), and full `eligibility.ok` (`:1561-1572`).
- **Handler → engine mutation.** `allocateEcosystemRecordId` (`ecosystem-markets.ts#allocateEcosystemRecordId:50-69`) derives `ECO-<year>-<day>-<sequence>` from persisted `nextRecordSequence` and numeric suffixes. `ecosystemEnrollmentRecord` (`:188-227`) or `ecosystemEnrollmentRecordForSeason` (`:522-529`) builds the record; `ecosystemRegistryFeeCents` (`:157-162`) derives the fee from `registry_fee_cents_per_acre × acres`. Ledger posts `professional_fees` debit / `cash` credit (`advanced-systems.ts:2145-2164`; `programs.ts:1663-1682`); `finance.cashCents` recomputed from `accountBalanceCents`. Records appended with `nextRecordSequence` and `lastUpdateYearIndex/Day` (`:2173-2179`, `programs.ts:1691-1697`).
- **Short-term contract.** `ecosystemShortTermProgram` (`ecosystem-markets.ts:104-111`) sets `contract_years = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` (`:72`); only the programs-domain tool calls it (`programs.ts:1539`). The generic advanced-systems tool calls `ecosystemEnrollmentRecord` with no `contractYears`, so `eco-carbon-cover` uses the catalog 5-year term and cannot expire inside 365 days.
- **Scheduler / Night caller.** None at enrollment. Expiry/settlement is Night-owned (stage 4).
- **Persisted state / invariants.** `state.ecosystemMarkets.{records, nextRecordSequence, lastUpdateYearIndex, lastUpdateDay}`. `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemMarkets` (`:1009-1035`) checks unique ids, `nextRecordSequence >= highest numeric suffix`, valid dates, and `assertEcosystemRecord` (`:1038-1094`) bounds status, acres, years, fee, uncertainty, permanence, settlement stamps and paired year/day. Because ids are engine-allocated, the prior duplicate-id invariant crash is closed.
- **Observation / recovery.** `get_ecosystem_markets` lists records with `navCents`/`pendingClawbackCents`; notices appear only at expiry/settlement. Caller `recordId` is ignored and echoed (`:2186-2188`, `programs.ts:1704-1706`) or rejected when it collides (`programs.ts:1575-1587`), so a retry cannot mint a duplicate id. Expired records are not active for `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict` (`ecosystemRecordActive` at `:315-321`), so a later season re-enrollment is allowed.
- **Ledger / NAV.** One fee posting only; no credit NAV until verification (`ecosystemCreditsNavCents:747-766`).

## Evidence matrix

| Gate | What current source shows | Symbol | Evidence class |
|---|---|---|---|
| Exposed | Two named enroll tools; both provider-visible, different domains/phases/schemas | `advanced-systems.ts:2043-2193`; `programs.ts:1512-1711`; `registry.ts:962-970` | source-verified |
| Reachable | No domain prerequisite; program/field/cash gates; season tool additionally enforces duplicate + stacking | `registry.ts:1054-1088`; `programs.ts:1588-1622` | source-verified |
| Executed | Engine-allocated id, catalog-derived fee, balanced fee posting, record append | `ecosystem-markets.ts:50-69`, `:157-162`; `advanced-systems.ts:2105-2179` | source-verified |
| Effective | One record per `ECO-*` id with program, field, practice, acres, term, fee, permanence | `ecosystem-markets.ts:188-227` | source-verified |
| Observable | Record + fee + `pendingEvidence` / `ignoredArgs` returned; `get_ecosystem_markets` reads state | `advanced-systems.ts:2181-2189`, `:307-350` | source-verified |
| Settled / durable | Fee in ledger; invariants validate seam on next tick | `invariants-advanced-systems.ts:1009-1094` | source-verified |
| Repeatable | Season tool refuses duplicate/stacking and clamps uncertainty; generic tool does neither and persists any finite uncertainty value | `programs.ts:1588-1622`, `:1636-1642` vs `advanced-systems.ts:2087-2105`, `:2117-2125` | source-verified (EC-01, EC-08) |

## Notes / residual findings

- **EC-01 (High):** the generic `enroll_ecosystem_market` outlet has no `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict` call, uses the catalog 5-year term instead of the season option, and accepts caller uncertainty unclamped. Two records on one field-year can therefore be created. Cash double-payment is prevented by `ecosystemSettlementOnceKey` (stage 4), but duplicate verification and transient NAV double-count remain.
- **EC-08 (Critical):** `advanced-systems.ts:2117-2125` persists any finite caller `measurementUncertaintyPct`, but `invariants-advanced-systems.ts:1065`/`:1341-1346` require `[0,100]`; a value such as `150` returns `OK` and then throws `TypeError` on the next validated tick or snapshot read. The provider schema for the key is unbounded (`input-schema-fallbacks.ts#toolArgSchema:1841-1854`). The season tool avoids this only via `clampEcosystemPercentage` (`programs.ts:469-472`).
- **EC-04 (Medium):** both outlets persist caller `measurementUncertaintyPct` (`advanced-systems.ts:2117-2125`; `programs.ts:1636-1642` with only a `[0,100]` clamp); no published state-derived floor for `measurement: "model"`.
- **EC-03 (High):** `ecosystemEnrollmentRecord:225` sets `permanenceYears = min(10, contractYears)`, so the season tool's 1-year term reduces the 10-year permanence obligation to 1 year.
- Good news, source-verified: duplicate caller ids can no longer crash the invariant sweep (`allocateEcosystemRecordId`, invariant `nextRecordSequence` check), and `programs.ts` rejects a colliding caller id before posting a fee.

Findings: [EC-01, EC-03, EC-04, EC-08](../findings-and-fixes.md).
