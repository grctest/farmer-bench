# Stage 5 — Reachability

**Verdict: Partially functional.** Enrollment, verification, settlement, cancellation and a status read are all exposed and reachable from the opening. `programsToolEntries` exposes season enrollment + cancellation, with verification in the sibling `advancedSystemsToolEntries`. The top finding is the **annual enrollment tool that bypasses the guards the season path enforces** and enrolls despite failed evidence (EC-01, Medium).

## Intent from the design docs (source-verified)

`lat.md/tool-catalog.md` lists `programsToolEntries` for programs and `advancedSystemsToolEntries` for "negotiation, options, ecosystem markets and supply shocks". `lat.md/marketing-channels.md#Ecosystem markets` says the one-year term makes settlement reachable in a season. `lat.md/tools.md#Agent tools#Observations` requires alerts/onboarding hints to name real enabling tools.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Status read | `get_ecosystem_markets` (read-only, phase `*`) | advanced-systems order 117 | `ecosystemTool` | none | — | — | per-record `navCents`, `pendingClawbackCents`, totals | read-only | `advanced-systems.ts#ecosystemTool` (L307-350) | source-verified |
| Enroll (season) | `enroll_ecosystem_market_season` — `programId`, `fieldId`, `cropId`, `practice`, `acres`, `recordId`, `measurementUncertaintyPct` | `programsToolEntries` order 24.4, phase `M/A/E`; provider-visible | season handler | **checks** CRP, field/practice eligibility, duplicate, stacking; 1-year term | — | record + fee | result | fee post | `programs.ts#enroll_ecosystem_market_season` (L1512-1710) | source-verified |
| Enroll (annual) | `enroll_ecosystem_market` — `programId`, `fieldId`, `cropId`, `practice`, `acres`, `loggedActions`, `recordId`, `measurementUncertaintyPct` | `advancedSystemsToolEntries` order 123, phase `*`; provider-visible | `enrollEcosystemTool` | **only** field-exists + CRP checks; catalog 3–5y term; enrolls with `pendingEvidence` | — | record + fee | result | fee post | `advanced-systems.ts#enrollEcosystemTool` (L2043-2193) | source-verified |
| Verify | `verify_ecosystem_credits` — `recordId` required, `field_id`, `loggedActions`, `practice` | order 124, phase `*` | `verifyEcosystemTool` | verified record + one-year credits | — | record | result reasons | no cash | `advanced-systems.ts#verifyEcosystemTool` (L2195-2292) | source-verified |
| Settle | `settle_ecosystem_credits` — `recordId` (schema key present) | order 125, phase `*` | `settleEcosystemTool` | settlement marker | two Night sweeps (see stage 3) | record + once-key | notice | cash/other_income | `advanced-systems.ts#settleEcosystemTool` (L2294-2396) | source-verified |
| Cancel | `cancel_ecosystem_enrollment` — `recordId`, `reversalPct` | programs order 24.5, phase `M/A/E` | cancel handler | cancels + clawback | none | record | result | fine post | `programs.ts#cancel_ecosystem_enrollment` (L1712-1838) | source-verified |
| Deadlines / expiry | engine-side | Night via `sweepComplianceFilings:321` + financial lifecycle | `expireEcosystemRecordsForState` | expires at term end, auto-settles | yes | status `expired`, marker | `ECOSYSTEM_RECORD_EXPIRED`, `ECOSYSTEM_CREDITS_SETTLED` | once-key | `ecosystem-markets.ts#expireEcosystemRecordsForState` (L834-928) | source-verified |
| Opportunity / observation | `get_profit_levers`, `get_observation` | read-only | `sell_ecosystem_credits` lever, ecosystem slice | none | — | — | enabling hints | — | `profit-opportunities.ts:360,646`, `observe-views.ts:1803-1821` | source-verified |

## Full trace (source-verified)

1. **One registry entry per name.** `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` appear only in `advanced-systems.ts`; `enroll_ecosystem_market_season` and `cancel_ecosystem_enrollment` only in `programs.ts`. No placeholder/shadow entry. `TOOL_BY_NAME` (`tools/registry.ts`) throws on duplicate names at construction.
2. **Availability from the opening.** None of the ecosystem tools declares `placeholder`, `agentSafe:false`, `prerequisite` or a restricting `available` predicate, and `ecosystem_markets` is not a domain in `activeDomains` (`active-domains.ts:11-35`). `providerVisibleTools()` (L968) exposes all of them; `availableToolsForState` (L1054) admits them in their declared phases.
3. **Schema parity.** `recordId` is present in the committed arg-key table for `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` (`tools/input-schema-fallbacks.json`), and the season tool's `recordId`/`measurementUncertaintyPct` are declared honoured (`input-schema-fallbacks.ts:526-533`). See "Resolved" below.
4. **Second season.** Field-year guards key on `startedYearIndex === state.clock.yearIndex` (`ecosystem-markets.ts:324-351`), so a new year's enrollment is not a conflict. Settlement once-key includes the year (`ecosystemSettlementOnceKey`, L457-472), so a year-1 payment does not suppress a year-2 payment. A short-term record settles or expires at day-of-enrollment in the following year; within a 365-day run the explicit `settle_ecosystem_credits` is the reachable payment (the annual tool's catalog term is beyond the horizon — a further reason to prefer the season tool).
5. **Recovery.** Rejection codes are specific: `PROGRAM_CONFLICT`, `ALREADY_ENROLLED`, `FIELD_PRACTICE_INELIGIBLE`, `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`), `UNKNOWN_RECORD`, `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE`, `REJECTED` + reasons. Non-destructive: rejections return the unchanged state.

## Resolved item (do not re-report)

- **`recordId` missing from settle/cancel provider schema** (older v6 finding) — resolved at current source. `tools/input-schema-fallbacks.json` lists `recordId` for both `settle_ecosystem_credits` and `cancel_ecosystem_enrollment`, and `TOOL_ARG_KEYS_BY_NAME` merges `raw.tools` (`input-schema-fallbacks.ts:297-313`). Not re-reported as open.

## Open findings

**EC-01 (Medium, top): annual enrollment bypasses the guards.** `advanced-systems.ts#enrollEcosystemTool` (L2087-2105) checks only the CRP conflict before `allocateEcosystemRecordId`. It never calls `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict`, both of which the season tool enforces (`programs.ts:1588-1622`). It also filters eligibility reasons to `no_field`/`unknown_field` (L2077-2086), so `acres_exceed_field`, missing practice actions and practice mismatches are returned as `pendingEvidence` while the record is still enrolled and the fee charged. Two records can occupy one field-year and both pay a registry fee; acres larger than the field create a record that can never verify (`ecosystemEvidenceValid` rejects `record.acres > field.acres`, L253). Fix/regressions: `findings-and-fixes.md#EC-01`.

**EC-06 (Low): readiness drift in observation/opportunity.** `observe-views.ts:1803-1813` hardcodes `enablingTool: 'settle_ecosystem_credits'` for every record (an enrolled/rejected record is pointed at a tool that answers `NOT_VERIFIED`; a settled one answers `ALREADY_SETTLED`), and `profit-opportunities.ts:646-650` still advertises `sell_ecosystem_credits` for a settled-but-verified record. Fix/regressions: `findings-and-fixes.md#EC-06`.

**EC-07 (Low): `loggedActions` accepted then discarded.** `enrollEcosystemTool` reads caller `loggedActions` (`advanced-systems.ts:2066-2070`) and passes it to `ecosystemFieldPracticeEligible`, whose input type declares `loggedActions?` but whose body never reads it (`ecosystem-markets.ts:279-312`). The tool's `ignoredArgs` echoes only `recordId` (L2186-2188), so a caller believes the actions counted when they did not. Fix/regressions: `findings-and-fixes.md#EC-07`.

## Gate assessment

- **Exposed/Reachable/Executed:** pass for all five public tools and the Night expiry.
- **Effective:** partial — the season path is guarded, the annual path is not (EC-01).
- **Observable/recoverable:** partial — codes are specific and non-destructive, but hints are status-blind (EC-06) and one arg is silently dropped (EC-07).
- **Settled/durable & repeatable:** pass — once-key is year-scoped, so a second season re-enrolls without carrying payment forward; no harness crash path was found in source.

**Evidence class:** all rows source-verified; no runtime probe.
