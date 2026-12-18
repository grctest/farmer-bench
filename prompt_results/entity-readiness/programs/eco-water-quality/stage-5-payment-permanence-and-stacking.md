# Stage 5: Payment, permanence and stacking — `eco-water-quality`

Verdict: **Partially functional** · Evidence class: **source-verified** (runtime not re-probed).

The question: does `ecosystemCreditPaymentCents` pay once in the program's own `lb-N-reduced` unit with no caller price, does `ecosystemPermanenceClawback` debit a reversal inside the three-year term, and does `ecosystemStackingConflict` prevent an overlapping carbon/biodiversity claim on the same acre-year (with `programStackingAllowed` reserved for FSA/CRP/disaster programs)?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol | Class |
|---|---|---|---|---|
| Exposed | Pass | `settle_ecosystem_credits` (advanced, order 125, phase `*`), `cancel_ecosystem_enrollment` (programs, order 24.5, phase `M/A/E`), `get_ecosystem_markets` clawback preview; Night expiry via compliance sweep | `advanced-systems.ts:2294-2396`; `programs.ts:1712-1838`; `advanced-systems.ts:327-330`; `compliance.ts:321` | source-verified |
| Reachable | Pass | Settle requires `status === 'verified'`, unsettled, no CRP conflict, resolvable program, positive price | `advanced-systems.ts:2307-2354` | source-verified |
| Executed — no caller price | Pass | `ecosystemSettlementCents(record, program)` uses catalog price × issued credits (tool) or the verification-time quote (Night); caller args never price the payment | `ecosystem-markets.ts:416-427, :930-939`; `advanced-systems.ts:2351` | source-verified |
| Executed — own unit | Pass | Record carries `creditUnit: program.credit_unit` = `lb-N-reduced`; `creditsIssued` counted in that unit | `ecosystem-markets.ts:214, :500-510`; `programs.json:34` | source-verified |
| Settled once — double payment | Pass (resolved) | `ecosystemSettlementOnceKey` = `ecosystem:<fieldId>:<verificationYear>`; checked in the settle tool, the Night sweep and the verify guard | `ecosystem-markets.ts:453-472, :704-715, :868`; `advanced-systems.ts:2347-2350` | source-verified |
| Permanence clawback | Partial | `ecosystemPermanenceClawback` pays `2×` paid credits when `yearsHeld < record.permanenceYears`; season records store `permanenceYears = 1`, so the program's 3-year term rarely binds on the reachable in-season path | `ecosystem-markets.ts:953-993, :998-1019`; `programs.ts:1743-1749`; `ecosystem-markets.ts:225` | source-verified |
| Stacking — ecosystem records | Partial | `ecosystemStackingConflict` blocks an active record with the same `fieldId` **and `startedYearIndex`**; records started in adjacent years can both claim/verify the same acre-year (payment is still deduped) | `ecosystem-markets.ts:314-335, :566-581, :680-693` | source-verified |
| Stacking — FSA/CRP/disaster | Pass | `programStackingAllowed` is confined to FSA/CRP/EQIP/lease programs; ecosystem records are gated by `crpConservationConflict`, not by that helper | `programs.ts:108-120`; `programs.ts:265-284`; `tools/registry/programs.ts:573, 756, 796, 1280, 1483`; `tools/registry/leases.ts:2209` | source-verified |
| Observable and recoverable | Pass | Settlement notice `ECOSYSTEM_CREDITS_SETTLED`, marker `credits settled` + typed year/day; `ALREADY_SETTLED`, `NOT_VERIFIED`, `NOTHING_TO_SETTLE`, `PROGRAM_CONFLICT`; pending clawback preview | `ecosystem-markets.ts:434-451, :1007-1019`; `advanced-systems.ts:2311-2354` | source-verified |
| Ledger / NAV | Partial | Payment posts `cash`/`other_income`; clawback posts `fines` with cash/payable split and a standing hit. NAV for verified-unsettled credits re-subtracts the already-expensed registry fee | `advanced-systems.ts:2355-2393`; `programs.ts:1764-1817`; `ecosystem-markets.ts:941-951` | source-verified |
| Repeatable | Pass | Second settle returns `ALREADY_SETTLED`; cancel of a cancelled record returns `ALREADY_SETTLED`; Night sweep re-checks the once key and `ecosystemCreditsSettled` | `advanced-systems.ts:2314-2316, :1730-1732`; `ecosystem-markets.ts:849-898` | source-verified |

## Complete trace

- **Public tool / action and exact schema:** `settle_ecosystem_credits` (order 125, phase `*`, description-based fallback schema; handler reads `recordId`), `cancel_ecosystem_enrollment` (order 24.5, domain/action `programs`/`cancel_ecosystem_enrollment`, phase `M/A/E`, handler reads `recordId` and `reversalPct`), and the read-only `get_ecosystem_markets`. Night auto-settlement is not a tool action; it runs inside `sweepComplianceFilings`.
- **Registration and availability predicate:** one entry per name, no placeholder/agentSafe gate; the advanced settle tool is phase `*`, the cancel tool `M/A/E` (`tools/registry.ts:962-970, :1054-1088`). No shadow registration.
- **Handler:** settle → status/once-key/CRP/program/price guards → ledger posting → `ecosystemSettlementMarker` → state replace. Cancel → `ecosystemYearsHeld` → `ecosystemPermanenceClawback` → status update → `fines` and cash/payable postings + processor standing hit.
- **Engine mutation:** `state.ledger` gains a balanced posting; `finance.cashCents` re-derived from `accountBalanceCents`; record gains `note: 'credits settled'` and typed `settledYearIndex/settledDay` (settle) or `status: 'cancelled'` and `creditsIssued: 0` (cancel with breach).
- **Scheduler / Night caller:** `expireEcosystemRecordsForState` is invoked by `sweepComplianceFilings` (`compliance.ts:316-324`); it expires term-ended records and auto-settles verified ones from `settlementQuoteCents` under the same once key (`ecosystem-markets.ts:834-928`).
- **Persisted state and invariants:** the settlement marker pair, `creditsIssued`, `status`, `permanenceYears` and `contractYears/termYears` are all checked at tick boundaries (`invariants-advanced-systems.ts:1037-1094`); the ledger once key survives snapshots (`ledger.ts#hasLedgerOnceKey`).
- **Observation / alert:** settlement notice + marker; `ECOSYSTEM_RECORD_EXPIRED` notice with `uniqueNoticeId`; read tool publishes `navCents` and `pendingClawbackCents`.
- **Ledger and NAV settlement:** one payment per field-year; NAV bucket counts verified-unsettled credits via `ecosystemCreditsNavCents` (`scoring.ts:279-300`), and `assembleNav` applies the `ecosystemCredits` haircut with the `ecosystemCreditsNavCents` alias guard (`scoring.ts:908-909, :1433-1440`).
- **Repeatability / economics:** no second payment, no second clawback; economic magnitude (10,800c/acre gross at 12 units × 900c less fee/uncertainty) is a projection only. Cashless cancellation accrues the unpaid clawback to `accounts_payable` rather than truncating it (`programs.ts:1765-1799`).

## Findings

- **F-01 (High, cross-stage)** — the reachable in-season path stores `permanenceYears = 1`, so the advertised three-year permanence and the 2× clawback obligation do not bind for those records. See `findings-and-fixes.md`. EW-02.
- **F-04 (Medium)** — `ecosystemStackingConflict` keys on `startedYearIndex`, not the claim/verification year; two records started in adjacent years can both be verified for the same acre-year, and `ecosystemCreditsNavCents` then counts both while unsettled. Payment itself is deduped (F-05 resolved). EW-06 residual.
- **F-05 (Low)** — `ecosystemNavCents` subtracts the already-expensed registry fee a second time; the scoring fallback tests the legacy `note` rather than `ecosystemCreditsSettled`. NAV quirks.

## Resolved since prior audit

- **Prior F-05 / EW-01, same acre-year paid twice (resolved for payment):** `ecosystemSettlementOnceKey` now derives from `fieldId` and the verification year and is enforced in all three paths — `verifyEcosystemCreditsFromState`'s `FIELD_YEAR_SETTLED` guard (`ecosystem-markets.ts:704-715`), `settle_ecosystem_credits` (`advanced-systems.ts:2347-2350`), and the Night sweep (`ecosystem-markets.ts:868-869`). A second record can no longer post a second payment for the same field-year. The residual overlapping-record/NAV issue is F-04 above, not a double payment.
- **Caller price (resolved, per prompt's post-remediation note):** settlement uses the catalog price/verification quote; there is no price argument on either payment tool.
- **Typed settlement marker (new):** `settledYearIndex/settledDay` are written alongside the note (`ecosystemSettlementMarker`, `ecosystem-markets.ts:434-444`) and validated by the invariant; `ecosystemCreditsSettled` reads both.
