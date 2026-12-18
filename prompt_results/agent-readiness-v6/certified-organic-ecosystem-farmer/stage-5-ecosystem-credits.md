# Stage 5 - Ecosystem credits

**Verdict: Partially functional.**
The enroll -> verify -> settle -> cancel pipeline exists with one registration per public name, state-derived evidence checks, one-time settlement, NAV carry and a permanence clawback. Three defects keep it from being trustable: unbound log entries satisfy the practice evidence, the annual enrollment path skips the duplicate/stacking guards, and the settlement/cancellation handlers require a `recordId` the provider schema never declares.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Enroll (annual) | `enroll_ecosystem_market` - generated: `action, cancelFeeCents, feeCentsPerUnit, field_id, heatedWater, payForSandbags, practice, practiceStarted, programme, programmeId, verb, water*` (+ COMMON `acres`, `cropId`, `fieldId`) | `ecosystemTool` group, order 123, phase `*` | `advanced-systems.ts:2043-2192` | appends record from `ecosystemEnrollmentRecord` (catalog term), posts registry fee | none | `ecosystemMarkets.records[]`, `nextRecordSequence`, `lastUpdateYearIndex/Day`; `assertEcosystemMarkets` | none directly | fee: debit `professional_fees`, credit `cash` | `enrollEcosystemTool` | source-verified |
| Enroll (season) | `enroll_ecosystem_market_season` - domain schema plus `recordId, measurementUncertaintyPct` (provider schema is the broad programs validation set) | `programsToolEntries` order 24.4, phase `M/A/E` | `programs.ts:1512-1710` | same with `contractYears: 1`; **checks** `ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict`, CRP conflict, practice evidence | none | same | none | fee: debit `professional_fees`, credit `cash` | `enroll_ecosystem_market_season` | source-verified |
| Verify | `verify_ecosystem_credits` - `recordId` (required), `field_id, loggedActions, practice` | order 124, phase `*` | `advanced-systems.ts:2195-2292` | `verifyEcosystemCreditsFromState` -> `verifyEcosystemCreditsForYear` -> `verifyEcosystemCredits` | none | record `status: verified`, `creditsIssued`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`, optional `measurementAdvisory`, `rejectionReason`; invariant checks quote/year/day | result record + reasons | no cash | `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:633`) | source-verified |
| Settle | `settle_ecosystem_credits` - provider keys `action, bookCents, priceCentsPerBu, price_basis, programme, programmeId, verb` - **no `recordId`** | order 125, phase `*` | `advanced-systems.ts:2294-2396` | marks `settledYearIndex/Day`, note `credits settled` | none | same record; `ecosystemCreditsSettled` | notice `NOTICE-ECOSYSTEM-SETTLED-<id>` only on the auto path | cash debit / `other_income` credit, once-key `ecosystem:<field>:<year>` | `settle_ecosystem_credits` | source-verified |
| Cancel | `cancel_ecosystem_enrollment` - provider keys lack `recordId` | order 24.5, phase `M/A/E` | `programs.ts:1712-1838` | `cancelEcosystemEnrollmentRecord` + clawback posting | none | record status; invariant | result `cancelled`, `recordStatus`, `yearsHeld`, `clawbackCents`, `reason`, standing before/after | `fines` debit; `cash`/`accounts_payable` credit | `cancel_ecosystem_enrollment` | source-verified |
| Status | `get_ecosystem_markets` | order 117, phase `*` | `advanced-systems.ts:307-350` | read | - | - | per-record `navCents`, `pendingClawbackCents`, totals | read-only NAV | `ecosystemNavCents` / `ecosystemPendingClawbackCents` | source-verified |
| Auto-expiry | engine-side | `sweepComplianceFilings` (`compliance.ts:321`) and `advanceFinancialLifecycles` (`financial-lifecycle.ts:246-296`) | `expireEcosystemRecordsForState` | expires at term end and auto-settles verified records | both in Night | status `expired`, settlement marker | `ECOSYSTEM_RECORD_EXPIRED` / `ECOSYSTEM_CREDITS_SETTLED` notices | same once-key on every path | `expireEcosystemRecordsForState` (`ecosystem-markets.ts:834`) | source-verified |
| NAV | scoring | `scoring.ts:283` | `ecosystemCreditsNavCents` | read | - | verified, unsettled, not already ledger-settled | `get_nav_breakdown` row | holding at par, forced 0.5 haircut | `ecosystemCreditsNavCents` (`ecosystem-markets.ts:747`) | source-verified |
| Clawback | engine | - | `ecosystemPermanenceClawback` | 2x paid if `yearsHeld < permanenceYears`, else `paid*reversalPct` | - | - | projected by `get_ecosystem_markets` | posts `fines` | `ecosystem-markets.ts:954-1019` | source-verified |

## Evidence path (source-verified)

`verifyEcosystemCreditsFromState`:
1. record must be `enrolled|pending|verified`;
2. `ecosystemEvidenceEvidenceValid`: evidence `fieldId` non-empty, `loggedActions` non-empty, `practice` equals the record practice; with state, the field must exist, `record.acres <= field.acres`, and every logged action must appear in `extendedSystems.operationsLog` as `filedByAgent && action === action && targetId === fieldId`;
3. `ecosystemFieldPracticeEligible` -> `evaluatePracticeEvidence` requires the catalog practice actions (`cover_crop: ['plant']`, `nutrient_management: ['fertilize']`, `habitat_strip: ['plant','terminate']`) with the same agent-filed unbound entries;
4. no stacking conflict on the field-year, no CRP conflict, no existing field-year settlement once-key;
5. one year of credits: `acres x rate(kind) x (1 - uncertainty)`; remote-sensing without fresh imagery adds a 5% advisory uncertainty.

`file_log_entry` (Stage 3) requires no work order, so step 2/3 is satisfiable by typing the action. Example: `file_log_entry {action: 'plant', targetId: 'F-001'}` then `enroll_ecosystem_market` / `enroll_ecosystem_market_season` for `eco-carbon-cover` with `practice: 'cover_crop'`, then `verify_ecosystem_credits {recordId, fieldId: 'F-001', loggedActions: ['plant'], practice: 'cover_crop'}`, then `settle_ecosystem_credits` (if `recordId` can be supplied). For water quality the credit rate is 12 units/acre-year at 900 c/unit = 10,800 c/ac against a 250 c/ac fee.

## One registration per public name (source-verified)

`get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` are registered only in `advanced-systems.ts`; `enroll_ecosystem_market_season` and `cancel_ecosystem_enrollment` only in `programs.ts`. There is no shadow registration. The two enrollment paths are distinct public names writing the same record array; the annual one uses the catalog term, the season one forces a 1-year term.

## Defects

1. **Practice evidence is forgeable** (Critical, CO-02): see above. The documented claim "state-backed field/practice evidence" resolves only to agent-typed log text.
2. **Annual path lacks guards** (High/Medium): `enroll_ecosystem_market` does not call `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict` and enrolls even when practice evidence is missing (`pendingEvidence`), while the season path refuses. Result: two paid enrollments on one field-year; the second is rejected at verification.
3. **`recordId` missing from the schema** (High for native callers): `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` read `recordId`, but neither declares it (no hand-written schema, no `TOOL_ARG_KEYS_BY_NAME` entry, not in `COMMON_TOOL_ARG_KEYS`). The committed `docs/reference/tools/ecosystem-markets.json` shows the settle schema without it.
4. **Auto-expiry settlement is outside a one-year horizon** (Medium): a record started day 5 year 0 with a 1-year term ends day 5 year 1, so within a 365-day run only the manual `settle_ecosystem_credits` path can pay; the auto path is reachable only in multi-year runs.
5. **Cancelling an enrolled record is a no-op** (Medium): `ecosystemPermanenceClawback` returns `{0, verified, none}` for a non-verified record, so the cancel tool leaves the record active (status `enrolled`) and blocks the field-year, returning OK with `cancelled: false`.
6. **Clawback applies to unpaid credits** (Medium): once verified (not necessarily settled), cancelling claws back 2x the credit value as a real fine; nothing warns at verification time.

## Verdict rationale

- Exposed: yes, except `recordId` on settle/cancel for native callers.
- Reachable: enroll and verify yes; settle yes if `recordId` can be passed; auto-expiry no in one year.
- Executed: yes - records mutate and the ledger settles once.
- Effective: partially - credits are paid and NAV carries them, but the evidence gate is trivially satisfiable.
- Observable/recoverable: status tool shows NAV and pending clawback; rejection reasons are returned.
- Settled/durable: field-year once-key, settlement marker and invariant bounds hold; NAV drops after settlement to avoid double count.
- Repeatable/economical: one field-year per record; 40 acres of water quality pays ~432,000c against a 10,000c fee.
