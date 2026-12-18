# Stage 3: Enrollment

Verdict: **Partially functional** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | Two registered tools: `enroll_ecosystem_market` (phase `*`, order 123) and `enroll_ecosystem_market_season` (phase `M/A/E`, order 24.4); one entry each, no placeholder/shadow | `advanced-systems.ts:2043-2193`; `programs.ts:1512-1711`; `registry.ts:962-969`, `:1054-1088` | source-verified |
| Reachable | Program resolved from catalog, field required, acres within field, cash ≥ fee; season tool additionally checks duplicate id, duplicate enrollment and stacking conflict | `advanced-systems.ts:2054-2086`, `:2134-2144`; `programs.ts:1531-1622`, `:1651-1662` | source-verified |
| Executed | Engine allocates the id (`allocateEcosystemRecordId`), builds the record, posts a balanced professional_fees/cash entry at 400¢/acre and appends the record | `ecosystem-markets.ts:50-69`, `:188-227`; `advanced-systems.ts:2105-2190`; `programs.ts:1623-1708` | source-verified |
| Effective | **Partial:** full tool persists catalog 5 contract years and `permanenceYears = min(5, 5) = 5`; season tool persists 1 contract year and `permanenceYears = min(5, 1) = 1` | `ecosystem-markets.ts:199-226`, `:521-529`; `programs.ts:1539`, `:1627-1643` | source-verified — F-01 |
| Observable and recoverable | Both tools return `{record, feeCents}`; caller `recordId` is ignored and echoed; coded failures (`INSUFFICIENT_FUNDS` with `borrow_operating_line`, `ALREADY_ENROLLED`, `PROGRAM_CONFLICT`, `VALIDATION_ERROR`) | `advanced-systems.ts:2135-2143`, `:2181-2189`; `programs.ts:1575-1622`, `:1652-1662`, `:1699-1707` | source-verified |
| Settled and durable | Fee posted once per enrollment via `postLedgerEntry`; cash refreshed from `accountBalanceCents`; `nextRecordSequence` persisted; invariant validates unique ids and sequence high-water mark | `advanced-systems.ts:2145-2179`; `programs.ts:1663-1697`; `invariants-advanced-systems.ts:1009-1035`, `:1038-1094` | source-verified |
| Repeatable and economical | Second enrollment on the same field-season is refused **only by the season tool**; the full tool has no duplicate/stacking guard, though engine-id allocation prevents an id crash. Economics not established (no run) | `programs.ts:1573-1622`; `advanced-systems.ts:2087-2105`; operator constraint | source-verified — F-06; not re-probed |

## Complete trace

- **Public tool / action:** `enroll_ecosystem_market` → `ecosystemEnrollmentRecord`; `enroll_ecosystem_market_season` → `ecosystemShortTermProgram` → `ecosystemEnrollmentRecordForSeason` → `ecosystemEnrollmentRecord`.
- **Exact schema:** full tool uses generated migration schema from handler keys (`programId`, `fieldId`, `cropId`, `practice`, `acres`, `measurementUncertaintyPct`, `recordId`, …); season tool adds `recordId` and `measurementUncertaintyPct` explicitly (`programs.ts:1521-1528`) with those keys marked honoured (`input-schema-fallbacks.ts:526-533`).
- **Registration / availability:** group entries at `advanced-systems.ts:3096-3097` and `programs.ts:1512-1711` (24.4); `TOOL_BY_NAME` duplicate guard (`registry.ts:908-917`); `providerVisibleTools` admits both (`registry.ts:962-969`); phase gate `*` vs `M/A/E` via `toolsForPhase`/`availableToolsForState`.
- **Handler → engine mutation:** `ecosystemEnrollmentRecord` sets `status: 'enrolled'`, `contractYears`, `termYears`, `endsYearIndex/endsDay`, `creditUnit: 'habitat-acre-year'`, `registryFeeCents`, `permanenceYears`, and optional `measurementUncertaintyPct` (`ecosystem-markets.ts:207-226`). Fees: `ecosystemRegistryFeeCents` = round(400 × acres) (`:156-162`).
- **Scheduler / Night caller:** enrollment itself is synchronous; `expireEcosystemRecordsForState` runs from the Night compliance sweep (`compliance.ts:316-324`) and only expires/settles at contract end (`ecosystem-markets.ts:805-928`).
- **Persisted state / invariants:** `ecosystemMarkets.records` plus `nextRecordSequence`, `lastUpdateYearIndex/Day`; invariants check unique ids, field refs, positive acres, valid dates, bounded term/permanence (`invariants-advanced-systems.ts:1009-1094`).
- **Observation / alert:** returned record; deadline `ecosystem:end:<id>` with enabling tool `settle_ecosystem_credits` (`observe-alerts.ts:1026-1043`); status tool `get_ecosystem_markets` (`advanced-systems.ts:307-350`).
- **Ledger / NAV settlement:** registry fee debits `professional_fees`, credits `cash`; fee is also subtracted again in the unsettled-credit NAV bucket (F-08, stage 5).
- **Evidence class:** source-verified; no dispatcher probe.

## Findings

- **F-01 (High):** the in-season tool converts the catalog 5-year contract and 5-year permanence into 1 year. `ecosystemShortTermProgram` overrides only `contract_years` (`ecosystem-markets.ts:104-111`), but `ecosystemEnrollmentRecord` sets `permanenceYears: Math.min(program.permanence_years, contractYears)` (`:225`), so `termYears = 1` and `permanenceYears = 1` for every season enrollment (`programs.ts:1539`, `:1627-1643`). The five-year permanence clawback therefore stops binding after one year on the advertised in-season path.
- **F-06 (Medium, shared with stage 5):** the full `enroll_ecosystem_market` tool has no duplicate-enrollment or cross-program stacking guard (`advanced-systems.ts:2087-2105`); only the season tool checks them (`programs.ts:1573-1622`). Double payment is still blocked downstream by the field-year once-key, so this is a hidden-state/guard gap, not a mint.

Resolved here (not open): the prior duplicate-**id** crash — ids are engine-allocated and caller `recordId` is echoed as ignored (`ecosystem-markets.ts:50-69`; `advanced-systems.ts:2186-2188`; `programs.ts:1704-1706`).

Fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
