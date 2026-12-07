# Findings and fixes

Ranked by severity. Evidence classes: `source-verified`, `source-arithmetic`. No runtime probe was authorized.

## F-05-1 (High) Night auto-settlement cannot fire inside a 365-day season

- Evidence class: `source-verified` + `source-arithmetic`.
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (lines 170, 182-183), `#ecosystemRecordExpired` (623-635); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (245); `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (321).
- Why: a one-year season enrollment on year 0 day D gets `endsYearIndex = 1`, `endsDay = D`. `ecosystemRecordExpired` requires `yearIndex > endsYearIndex` or same year and `day >= endsDay`. In a 365-day run the clock never leaves year 0, so a record enrolled in year 0 never expires and neither Night settlement branch (financial-lifecycle or compliance sweep) can pay it. The engine comment claiming auto-settlement is "reachable in the default ruleset" is true across years but false within the benchmark horizon.
- Fix: settle verified credits at the first Night after verification (or on a season-close hook), not only at contract end; keep the completion guard. Alternatively, for the one-season option, stamp `endsYearIndex = startedYearIndex` and `endsDay = startedDay + 365` clamped to the year end so expiry lands inside the season.
- Regression: positive — enroll a one-season record on year 0 day 10, verify day 20, advance to Night day 30, expect exactly one `Auto-settle ecosystem credits` posting and one `ECOSYSTEM_CREDITS_SETTLED` notice. Negative — advance another Night and assert no second posting and no second notice.

## F-05-2 (Medium) Explicit tool stamps only the note, not the typed settlement fields

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (1807, 1845); `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (359-365).
- Why: the tool writes `{ ...record, note: 'credits settled' }` and leaves `status: 'verified'`, `creditsIssued`, and `settledYearIndex`/`settledDay` untouched. `lat.md/marketing-channels.md#Ecosystem markets` says settlement "stamps typed year/day fields alongside the note once-guard". Only `expireEcosystemRecordsForState` writes the typed fields (722-727). Two guards of different strength (`note` only vs note-or-fields) mean a future path that clears the note but keeps the typed fields would re-pay through the tool.
- Fix: in the tool, write `settledYearIndex: state.clock.yearIndex, settledDay: state.clock.day` next to the note, and replace the note-only checks in the tool and `financial-lifecycle.ts` with `ecosystemCreditsSettled(record)` (export it).
- Regression: positive — settle once, then call again and expect `ALREADY_SETTLED`. Negative — clear only the note in a test fixture while keeping the typed fields and assert the tool still refuses.

## F-05-3 (Medium) Two Night settlement implementations with different guards and payment sources

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (242-325) vs `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (666-758).
- Why: financial-lifecycle pays `ecosystemCreditPaymentCents(program, creditsIssued)` and checks only `note`; the compliance sweep pays `record.settlementQuoteCents` and checks `ecosystemCreditsSettled`. They can pay different amounts if `creditsIssued` and `settlementQuoteCents` ever diverge (e.g. a re-verification updates one), and they can disagree about whether a record is settled. Duplicate logic is the kind of seam that lets one path be fixed and the other not.
- Fix: make one exported engine function own expiry+settlement, pay from a single field, and have both Night callers delegate to it.
- Regression: positive — a record settled by one path yields no posting from the other on the same Night. Negative — a fixture where `creditsIssued` and `settlementQuoteCents` differ must still produce a single, documented amount.

## F-05-4 (Medium) Verified credits can be silently expired without payment

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (253-312).
- Why: when the record is expired and verified but the program is missing from `options.ecosystemPrograms`, or the computed `paymentCents <= 0`, control falls through to the generic expiry branch: status becomes `expired`, no ledger entry, no settlement marker, and only an `ECOSYSTEM_RECORD_EXPIRED` notice. The credits then drop out of NAV (`ecosystemCreditsNavCents` counts only `verified`) with no explicit loss signal.
- Fix: keep the record `verified` (or emit `ECOSYSTEM_SETTLEMENT_SKIPPED` with the reason and amount) until a payment or an explicit written-off decision is recorded.
- Regression: positive — a catalog with the program absent leaves the record verified and emits the skip notice. Negative — a normal record still settles exactly once.

## F-05-5 (Low) Settlement tool has no declared schema and `recordId` is not required

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (1787-1868); `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (276-390).
- Why: no `inputSchema` is declared and `recordId` is absent from `REQUIRED_TOOL_ARGS`, so the generated permissive schema accepts an empty call, which then returns `UNKNOWN_RECORD` with `recordId: ''` instead of a boundary validation error.
- Fix: declare `inputSchema: { type: 'object', required: ['recordId'], properties: { recordId: { type: 'string' } } }`.
- Regression: positive — `{ recordId: <valid> }` settles. Negative — `{}` returns `VALIDATION_ERROR`, not `UNKNOWN_RECORD`.

## F-05-6 (Low) Night settlement notice id has no year and is deduped away in later years

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (281-288).
- Why: `NOTICE-ECOSYSTEM-SETTLED-${record.id}` is checked against existing notice ids; after the first settlement the same id can never be appended again, so a later-year settlement of a re-verified record would be silent.
- Fix: include `${clock.yearIndex}-${clock.day}` in the id, as the compliance-path notice does.

## F-05-7 (Low) Cancelling a settled record charges a double clawback on already-paid credits

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (1195-1217); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (601-620), `#ecosystemPermanenceClawback` (784-823).
- Why: after the explicit tool settles a record the status is still `verified`, so cancellation is allowed and computes a permanence clawback of twice the credits' value, regardless of the cash already received in settlement. The cancel guard checks only `status === 'cancelled'`.
- Fix: refuse cancellation (or net the already-settled cash) when `ecosystemCreditsSettled(record)` is true; return `ALREADY_SETTLED` like the settlement tool does.
- Regression: positive — a settled record cannot be cancelled, or the clawback is net of the settled payment. Negative — an unsettled verified record still claws back at the documented rate.
