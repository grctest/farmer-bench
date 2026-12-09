# Findings and fixes

Ranked by severity. Evidence classes: `source-verified`, `source-arithmetic`. No runtime probe was authorized.

## F-05-1 (High) Night auto-settlement cannot fire inside a 365-day season

- Evidence class: `source-verified` + `source-arithmetic`.
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (lines 170, 182-183), `#ecosystemRecordExpired` (623-635); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (245); `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (321).
- Why: a one-year season enrollment on year 0 day D gets `endsYearIndex = 1`, `endsDay = D`. `ecosystemRecordExpired` requires `yearIndex > endsYearIndex` or same year and `day >= endsDay`. In a 365-day run the clock never leaves year 0, so a record enrolled in year 0 never expires and neither Night settlement branch (financial-lifecycle or compliance sweep) can pay it. The engine comment claiming auto-settlement is "reachable in the default ruleset" is true across years but false within the benchmark horizon.
- Fix: settle verified credits at the first Night after verification (or on a season-close hook), not only at contract end; keep the completion guard. Alternatively, for the one-season option, stamp `endsYearIndex = startedYearIndex` and `endsDay = startedDay + 365` clamped to the year end so expiry lands inside the season.
- Regression: positive — enroll a one-season record on year 0 day 10, verify day 20, advance to Night day 30, expect exactly one `Auto-settle ecosystem credits` posting and one `ECOSYSTEM_CREDITS_SETTLED` notice. Negative — advance another Night and assert no second posting and no second notice.
- Re-verified: `ecosystemEnrollmentRecord` sets `ends = addYears(yearIndex, day, contractYears)` (`ecosystem-markets.ts:170`, `:849-856`) and `ecosystemRecordExpired` requires a later year or `day >= endsDay` in the end year (`:623-635`); both Night callers gate on it (`financial-lifecycle.ts:245`, `compliance.ts:321`) (source-verified + source-arithmetic).
- Fix assessment: valid, but it collides with F-05-3 and F-05-4 - all three touch the same Night settlement block, so they must land together under the single owner F-05-3 proposes. The alternative (stamping `endsYearIndex = startedYearIndex` for the one-season option) must be scoped to one-season records only, or multi-year enrollments would expire immediately; clamp `endsDay` to 365 as the fix says.

## F-05-2 (Medium) Explicit tool stamps only the note, not the typed settlement fields

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (1807, 1845); `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (359-365).
- Why: the tool writes `{ ...record, note: 'credits settled' }` and leaves `status: 'verified'`, `creditsIssued`, and `settledYearIndex`/`settledDay` untouched. `lat.md/marketing-channels.md#Ecosystem markets` says settlement "stamps typed year/day fields alongside the note once-guard". Only `expireEcosystemRecordsForState` writes the typed fields (722-727). Two guards of different strength (`note` only vs note-or-fields) mean a future path that clears the note but keeps the typed fields would re-pay through the tool.
- Fix: in the tool, write `settledYearIndex: state.clock.yearIndex, settledDay: state.clock.day` next to the note, and replace the note-only checks in the tool and `financial-lifecycle.ts` with `ecosystemCreditsSettled(record)` (export it).
- Regression: positive — settle once, then call again and expect `ALREADY_SETTLED`. Negative — clear only the note in a test fixture while keeping the typed fields and assert the tool still refuses.
- Re-verified: the tool still checks only the note (`advanced-systems.ts:1807`) and writes only the note (`:1845`); `ecosystemCreditsSettled` is still private (`ecosystem-markets.ts:359-365`) and the typed fields are written only by the compliance Night path (`:722-727`) (source-verified).
- Fix assessment: valid. Exporting the predicate is required for the tool and `financial-lifecycle.ts` to share it; keep the note for backward compatibility with already-persisted runs.

## F-05-3 (Medium) Two Night settlement implementations with different guards and payment sources

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (242-325) vs `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (666-758).
- Why: financial-lifecycle pays `ecosystemCreditPaymentCents(program, creditsIssued)` and checks only `note`; the compliance sweep pays `record.settlementQuoteCents` and checks `ecosystemCreditsSettled`. They can pay different amounts if `creditsIssued` and `settlementQuoteCents` ever diverge (e.g. a re-verification updates one), and they can disagree about whether a record is settled. Duplicate logic is the kind of seam that lets one path be fixed and the other not.
- Fix: make one exported engine function own expiry+settlement, pay from a single field, and have both Night callers delegate to it.
- Regression: positive — a record settled by one path yields no posting from the other on the same Night. Negative — a fixture where `creditsIssued` and `settlementQuoteCents` differ must still produce a single, documented amount.
- Re-verified: Path A checks the note (`financial-lifecycle.ts:249`) and pays `ecosystemCreditPaymentCents(program, creditsIssued)` (`:257-260`); Path B checks `ecosystemCreditsSettled` and the prior status (`ecosystem-markets.ts:683-689`) and pays `settlementQuoteCents` (`:690-695`) (source-verified).
- Fix assessment: valid. This is the canonical fix that F-05-1, F-05-4 and F-05-6 should be sequenced behind; define the paid amount as the quote recorded at verification so NAV (`ecosystemNavCents`, `:772-781`) and cash agree.

## F-05-4 (Medium) Verified credits can be silently expired without payment

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (253-312).
- Why: when the record is expired and verified but the program is missing from `options.ecosystemPrograms`, or the computed `paymentCents <= 0`, control falls through to the generic expiry branch: status becomes `expired`, no ledger entry, no settlement marker, and only an `ECOSYSTEM_RECORD_EXPIRED` notice. The credits then drop out of NAV (`ecosystemCreditsNavCents` counts only `verified`) with no explicit loss signal.
- Fix: keep the record `verified` (or emit `ECOSYSTEM_SETTLEMENT_SKIPPED` with the reason and amount) until a payment or an explicit written-off decision is recorded.
- Regression: positive — a catalog with the program absent leaves the record verified and emits the skip notice. Negative — a normal record still settles exactly once.
- Re-verified: the fall-through still marks the record `expired` with no ledger entry or settlement marker (`financial-lifecycle.ts:297-312`), and `ecosystemCreditsNavCents` still counts only `verified` unsettled records (`ecosystem-markets.ts:581-598`) (source-verified).
- Fix assessment: valid. Emitting `ECOSYSTEM_SETTLEMENT_SKIPPED` with the reason and amount is the minimally invasive option; pair it with F-05-3's single owner so the skip is decided once.

## F-05-5 (Low) Settlement tool has no declared schema and `recordId` is not required

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (1787-1868); `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (276-390).
- Why: no `inputSchema` is declared and `recordId` is absent from `REQUIRED_TOOL_ARGS`, so the generated permissive schema accepts an empty call, which then returns `UNKNOWN_RECORD` with `recordId: ''` instead of a boundary validation error.
- Fix: declare `inputSchema: { type: 'object', required: ['recordId'], properties: { recordId: { type: 'string' } } }`.
- Regression: positive — `{ recordId: <valid> }` settles. Negative — `{}` returns `VALIDATION_ERROR`, not `UNKNOWN_RECORD`.
- Re-verified: `settleEcosystemTool` still declares no `inputSchema` (`advanced-systems.ts:1787-1796`) and `settle_ecosystem_credits` is still absent from `REQUIRED_TOOL_ARGS` (`registry.ts:276-390`) (source-verified).
- Fix assessment: valid. Mirror `verify_ecosystem_credits`'s schema (`advanced-systems.ts:1714-1725`) for consistency.

## F-05-6 (Low) Night settlement notice id has no year and is deduped away in later years

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (281-288).
- Why: `NOTICE-ECOSYSTEM-SETTLED-${record.id}` is checked against existing notice ids; after the first settlement the same id can never be appended again, so a later-year settlement of a re-verified record would be silent.
- Fix: include `${clock.yearIndex}-${clock.day}` in the id, as the compliance-path notice does.
- Re-verified: Path A still pushes `NOTICE-ECOSYSTEM-SETTLED-${record.id}` (`financial-lifecycle.ts:284`), while Path B uses `uniqueNoticeId('NOTICE-ECOSYSTEM-SETTLED-${record.id}-${clock.yearIndex}', ...)` (`ecosystem-markets.ts:711-715`) (source-verified).

## F-05-7 (Low) Cancelling a settled record charges a double clawback on already-paid credits

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (1195-1217); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (601-620), `#ecosystemPermanenceClawback` (784-823).
- Why: after the explicit tool settles a record the status is still `verified`, so cancellation is allowed and computes a permanence clawback of twice the credits' value, regardless of the cash already received in settlement. The cancel guard checks only `status === 'cancelled'`.
- Fix: refuse cancellation (or net the already-settled cash) when `ecosystemCreditsSettled(record)` is true; return `ALREADY_SETTLED` like the settlement tool does.
- Regression: positive — a settled record cannot be cancelled, or the clawback is net of the settled payment. Negative — an unsettled verified record still claws back at the documented rate.
- Re-verified: the tool rejects only `status === 'cancelled'` (`programs.ts:1195-1197`) and posts the clawback as `fines` debit / `cash` credit (`:1232-1249`); `ecosystemPermanenceClawback` returns `paid * 2` on a permanence breach regardless of cash already received (`ecosystem-markets.ts:793-806`) (source-verified).
- Fix assessment: valid. Note this also applies after Night Path A settlement: it sets `status: 'expired'`, not `cancelled`, so cancellation still proceeds and still charges the full double clawback.

## New findings (enhancement pass)

## NEW-01 (Medium) - A settled record can be re-verified in a later year, but its permanent settlement marker makes the new credits unpayable and invisible to NAV

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool` (`:1705-1783`); `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:466-468`), `#ecosystemCreditsSettled` (`:359-365`), `#ecosystemCreditsNavCents` (`:581-598`).
- Why: settlement never changes `status` away from `verified` and never clears the `credits settled` note. In a later year the verify tool has no settlement guard, and `verifyEcosystemCreditsForYear` only blocks a same-year re-verification (`lastVerificationYearIndex === yearIndex`), so it re-issues that year's credits and updates `settlementQuoteCents`. Both settlement paths then still see the old permanent marker (tool `:1807`, Night A `financial-lifecycle.ts:249`, Night B `ecosystemCreditsSettled`), so the new credits can never be paid; `ecosystemCreditsNavCents` also excludes the record entirely. `stage-4-record-completion-guard.md` noted the year-scoping gap, but it has no finding ID and no fix beyond "include the settled year".
- Exact fix: key the settlement marker by crop year (`settledYearIndex` compared to `clock.yearIndex`) and let `ecosystemCreditsSettled(record, yearIndex)` be the single predicate; on re-verification, either clear the old marker or pay the delta between the new quote and the amount already settled.
- Positive regression: verify and settle in year 0, re-verify in year 1, advance a Night - exactly one new posting for the year-1 credits and a second `ECOSYSTEM_CREDITS_SETTLED` notice.
- Negative regression: two settlements in the same year still pay once (`ALREADY_SETTLED`), and a record never re-verified has no second posting. (Requires a run crossing into year 1; outside the 365-day horizon.)

## Enhancement pass summary

| ID | Severity | Disposition |
|---|---|---|
| F-05-1 | High | Confirmed; fix-sequencing note added (collides with F-05-3/F-05-4) |
| F-05-2 | Medium | Confirmed; fix valid |
| F-05-3 | Medium | Confirmed; treated as the canonical owner for F-05-1/F-05-4/F-05-6 |
| F-05-4 | Medium | Confirmed |
| F-05-5 | Low | Confirmed |
| F-05-6 | Low | Confirmed |
| F-05-7 | Low | Confirmed; scope extended to Night-settled records |
| NEW-01 | Medium | New (permanent marker blocks later-year re-verified credits) |

Counts: confirmed 7, corrected 0, invalidated 0, new 1. All source-verified or source-arithmetic; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-05-1 | High | OPEN | A one-season record enrolled in year 0 ends in year 1 (`ends = addYears(yearIndex, day, contractYears)` at `src/farmbench/engine/ecosystem-markets.ts:170, 182-183`), and expiry requires a later year or `day >= endsDay` (`:623-635`); both Night callers gate on it (`src/farmbench/engine/financial-lifecycle.ts:245`; `src/farmbench/engine/compliance.ts:321`). |
| F-05-2 | Medium | OPEN | The settle tool still checks only the note (`src/farmbench/tools/registry/advanced-systems.ts:1964`) and writes only the note (`:2002`); `ecosystemCreditsSettled` is still private (`src/farmbench/engine/ecosystem-markets.ts:359-365`) and typed fields are written only by Path B (`:722-727`). |
| F-05-3 | Medium | OPEN | Path A pays `ecosystemCreditPaymentCents(program, creditsIssued)` with a note-only guard (`src/farmbench/engine/financial-lifecycle.ts:249, 257-260`); Path B pays `settlementQuoteCents` with the typed predicate (`src/farmbench/engine/ecosystem-markets.ts:683-695`). Canonical owner for F-05-1/F-05-4/F-05-6. |
| F-05-4 | Medium | OPEN | Verified records still fall through to plain expiry with no ledger entry or settlement marker (`src/farmbench/engine/financial-lifecycle.ts:297-312`); `ecosystemCreditsNavCents` counts only verified unsettled records (`src/farmbench/engine/ecosystem-markets.ts:581-598`). |
| F-05-5 | Low | OPEN | `settle_ecosystem_credits` still declares no `inputSchema` (`src/farmbench/tools/registry/advanced-systems.ts:1944-1952`) and is still absent from `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:446-560`). |
| F-05-6 | Low | OPEN | Path A still pushes `NOTICE-ECOSYSTEM-SETTLED-${record.id}` (`src/farmbench/engine/financial-lifecycle.ts:284`), while Path B uses a year-suffixed `uniqueNoticeId` (`src/farmbench/engine/ecosystem-markets.ts:711-715`). |
| F-05-7 | Low | OPEN | Cancellation still rejects only `status === 'cancelled'` (`src/farmbench/tools/registry/programs.ts:1692-1693`); the permanence clawback is still `paid * 2` regardless of cash already settled (`src/farmbench/engine/ecosystem-markets.ts:793-806`). |
| NEW-01 | Medium | OPEN | The verify tool has no settlement guard and `verifyEcosystemCreditsForYear` blocks only same-year re-verification (`src/farmbench/engine/ecosystem-markets.ts:466-468`) while the settled marker is permanent (`:359-365`) and NAV excludes the record (`:581-598`). Fix: year-scope the predicate; regression needs a year-1 clock. |
<!-- closure-pass:end -->
