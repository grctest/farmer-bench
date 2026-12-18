# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain; no runtime probe was run (operator brief: static evidence only).

Counts: **Critical 0 · High 1 · Medium 4 · Low 7**

---

## F-01 (High) — Night auto-settlement is unreachable in a 365-day season

**Stages:** 3, 5, 8.

**Evidence**

- Term end: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (line 206) calls `addYears(startYear, startDay, contractYears)`; `#addYears` (lines 1021–1028) returns `{ yearIndex: yearIndex + years, day }`; `contractYears >= 1` is enforced (lines 203–205), and the one-season helper `#ecosystemEnrollmentRecordForSeason` forces 1.
- Expiry predicate: `#ecosystemRecordExpired` (lines 791–803) requires the clock to reach `endsYearIndex/endsDay`.
- Season clock: `src/farmbench/engine/clock.ts#initialClock` starts `{ yearIndex: 0, day: 1 }`; `src/farmbench/runner/scripted-day-loop.ts#runScriptedFarmYearDays` (line 696) loops days 1–365; `src/farmbench/runner/personas.ts#runPersona` (line 761) defaults to 365 days; `advancePhase` (clock.ts, lines 122–130) only enters year 1 after day 365's Night.
- Live callers of the dead branch: `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 160) → `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` → `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (ecosystem block, lines 246–315); and `createFinanceSystem` (line 183) → `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (line 106) → `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (line 316) → `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (line 834).

**Impact:** an agent that waits for auto-settlement loses the credit for the season; the documented dual-path guarantee (and `lat.md/marketing-channels.md#Ecosystem markets` line 69, plus code comments at `ecosystem-markets.ts` lines 71–72, 100–103, 828–833) is not true for the benchmark. Only the explicit tool settles in-season.

**Fix:** in `ecosystemEnrollmentRecordForSeason` (or `ecosystemEnrollmentRecord` for one-season terms), clamp the term end into the season (e.g. `endsDay` = a published settlement day, or run the expiry/settlement check at day 365 for every verified record whose term is due). Coordinate with `ecosystemRecordExpired`, `expireEcosystemRecords` and the two Night callers. Add a seeded regression under `src/farmbench/runner/scripted.ts` that advances to that day.

---

## F-02 (Medium) — Verified credits can be expired unpaid; the documented quote fallback is defeated

**Stages:** 3, 8.

**Evidence**

- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` runs first (`finance-system.ts` line 160 vs 183). When `programs.find(...) === undefined` or `ecosystemSettlementCents(record, program) <= 0`, it falls through to the generic expiry branch (lines 298–313) and sets `status: 'expired'` without a payment or marker.
- `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (lines 849–857) only pays records that are newly expired **and were `verified` in the input state**. After the lifecycle pass they are already `expired`, so it can never pay them.
- The "no programme" configuration is real: `FinanceSystemOptions.ecosystemPrograms` is optional (`src/farmbench/engine/finance-system.ts`, lines 115–122), `facade.ts` exposes `hasEcosystemPrograms`, and the comment at `ecosystem-markets.ts` lines 828–833 explicitly claims the quote path covers the default ruleset without the programme option.

**Impact:** silent loss of the full credit whenever the catalog programme is absent, removed, or priced to zero. The frozen `settlementQuoteCents` is never used in that case.

**Fix:** in `advanceFinancialLifecycles`, do not expire a `verified` record that has no resolvable programme/payment; leave it for `expireEcosystemRecordsForState`, or settle it there from `ecosystemSettlementCents(record)`. Alternatively remove the quote-based duplicate and make the lifecycle pass the only authority (see F-09).

---

## F-03 (Medium) — `enroll_ecosystem_market` skips the duplicate/stacking guards and enrolls multi-year terms

**Stages:** 1, 2, 7.

**Evidence**

- `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (lines 2043–2193) checks only CRP conflict (lines 2089–2104) before `#allocateEcosystemRecordId` and `#ecosystemEnrollmentRecord` (lines 2105–2126). It never calls `#ecosystemEnrollmentDuplicate` or `#ecosystemStackingConflict`, and it does not use `#ecosystemShortTermProgram`.
- The sibling tool `src/farmbench/tools/registry/programs.ts` `enroll_ecosystem_market_season` (lines 1512–1711) does check both (lines 1588–1622) and uses the one-season programme (line 1539).
- Verification rejects a second active record on the same field-year: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (lines 680–693) → `PROGRAM_CONFLICT`, and the record is persisted as `rejected`.

**Impact:** an agent can pay two registry fees for one field-year; the second active record then blocks verification of the first attempt (`PROGRAM_CONFLICT`), permanently rejecting one record. It also makes the Night term end even further out (5-year carbon term).

**Fix:** add the same `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict` checks (and the short-term programme, or an explicit `termYears` argument) to `enrollEcosystemTool`, or remove the duplicate tool and keep `enroll_ecosystem_market_season`. Consider a per-record-id once key on the registry-fee posting.

---

## F-04 (Low) — Lifecycle pass writes a settlement marker and notice without a posting

**Stages:** 3, 4, 5, 7.

**Evidence**

- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (lines 262–295) calls `postLedgerEntry(...)` with `ecosystemSettlementOnceKey(record)` without checking `hasLedgerOnceKey` first.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (lines 169–174) returns the ledger unchanged on a duplicate once key.
- The pass still pushes `settledEcosystemIds`, the `ECOSYSTEM_CREDITS_SETTLED` notice and `ecosystemSettlementMarker(record, clock)`.
- Contrast: `expireEcosystemRecordsForState` pre-checks (line 869), and `settleEnergyContracts` pre-filters (lines 902–910).

**Impact:** a record whose field-year already has a ledger once key but no marker (migrated save, shared field-year record) is reported settled and can never be paid.

**Fix:** in `advanceFinancialLifecycles`, compute `onceKey`, return the record (or expire it) when `hasLedgerOnceKey(ledger, onceKey)`, and only push the notice/marker after a posting actually occurred (compare ledger identity before/after).

---

## F-05 (Medium) — Settlement is invisible in status and observations; the agent is told to retry

**Stages:** 1, 2, 4, 8.

**Evidence**

- `settleEcosystemTool` leaves `status: 'verified'` and pushes no notice (`src/farmbench/tools/registry/advanced-systems.ts`, lines 2373–2393).
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (lines 1803–1821) maps only id/program/status/credits/enablingTool and counts `verifiedCredits` by status.
- `projectExternalities` (`observe-views.ts`, lines 2138–2151) counts `status === 'verified'` records, settled or not.
- `src/farmbench/engine/profit-opportunities.ts` (`sell_ecosystem_credits`, lines 646–650 and 924–929) keeps the lever available for any verified record, settled or not.
- A retry of the tool returns `ALREADY_SETTLED` (`advanced-systems.ts`, lines 2314–2316).

**Impact:** an AI agent that trusts its observation keeps retrying a settled record; there is no way to see the settlement state from the standard observation, only from the raw record fields or a tool error.

**Fix:** project `settled: ecosystemCreditsSettled(record)` (and `settlementOnceKey`) in `get_ecosystem_markets`, `buildSalesObservationSlices` and `projectExternalities`; filter settled records from `sell_ecosystem_credits` availability; push `ecosystemSettlementNoticeId` from the explicit tool.

---

## F-06 (Medium) — Practice evidence is self-attested; a "paper claim" can earn credits

**Stages:** 1, 2.

**Evidence**

- `src/farmbench/tools/registry/records.ts` `file_log_entry` (order 99.1) → `src/farmbench/engine/operations-log.ts#fileOperationsLog` (lines 199–248) accepts any non-empty action string with an optional target and no work-order binding. Only the optional `workOrderId` branch checks a real order (lines 209–223).
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (lines 237–263) trusts any entry with `filedByAgent === true`, matching action and `targetId`.
- `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (lines 594–626) is documented as making "a paper claim cannot earn credits", but the only thing distinguishing a paper claim from a filed one is the `filedByAgent` flag the agent itself sets.

**Impact:** an agent can file `plant` on a field without planting anything and verify/settle a cover-crop carbon credit. The integrity gate is an attestation, not evidence.

**Fix:** bind practice evidence to completed work orders or verification outcomes (for example require `entry.workOrderId` whose order is `complete`, or a `dig_check`/inspection PASS on the same field), and add a cross-check in `ecosystemEvidenceValid` that the logged action's work order exists and covers the field.

---

## F-07 (Low) — Note-only legacy marker blocks payment; typed-only marker is double-counted in NAV

**Stages:** 4, 8.

**Evidence**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (lines 400–408) treats `note === 'credits settled'` as settled even with no typed fields and no ledger once key. The explicit tool then returns `ALREADY_SETTLED` forever.
- `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` (lines 279–300) fallback checks only the note, so a record with typed fields but no note would be valued as NAV even though `ecosystemCreditsSettled` says settled.

**Impact:** a migrated save can permanently strand a credit, or briefly double-count it in NAV.

**Fix:** make `ecosystemCreditsSettled` the single predicate used everywhere (including the scoring fallback), and reconcile note-only records against `hasLedgerOnceKey`; if no key exists, treat them as unsettled and allow settlement.

---

## F-08 (Low) — Multi-year re-verification can never be paid for later years

**Stages:** 2, 4.

**Evidence**

- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (lines 599–625) allows a new verification when `lastVerificationYearIndex !== current year`, overwriting `creditsIssued` and `settlementQuoteCents`.
- All verify paths spread the input record, preserving `settledYearIndex/settledDay/note`; every settlement path checks the marker first (`advanced-systems.ts` line 2314; `financial-lifecycle.ts` line 253; `ecosystem-markets.ts` line 852).

**Impact:** a multi-year contract pays once and then shows credits for later years that can never settle. At-most-once holds, but the annual credit is silently under-paid.

**Fix:** decide the contract: either settle once per contract (do not re-verify after settlement) or key settlement by verification year (include `lastVerificationYearIndex` in the marker rather than a boolean) and allow one payment per verified year.

---

## F-09 (Low) — Two settlement price sources under one once key

**Stages:** 3, 7.

**Evidence**

- Explicit tool and lifecycle: `ecosystemSettlementCents(record, program)` → `ecosystemCreditPaymentCents(program, creditsIssued)` (live catalog price) (`advanced-systems.ts` line 2351; `financial-lifecycle.ts` line 261).
- Sweep: `ecosystemSettlementCents(record)` → frozen `settlementQuoteCents` (`ecosystem-markets.ts` line 858).
- All three share `ecosystemSettlementOnceKey` (`ecosystem-markets.ts`, lines 416–427, 457–472).

**Impact:** the paid amount depends on which Night pass wins and on catalog price drift after verification; NAV uses the frozen quote. Not a double pay, but non-deterministic economics.

**Fix:** pick one authority (the frozen quote is the auditable choice) and use it in all three writers; or recompute the quote at settlement in one shared helper.

---

## F-10 (Low) — One failed verification permanently rejects the record

**Stages:** 2.

**Evidence:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` returns `{ ...record, status: 'rejected', creditsIssued: 0 }` for invalid evidence or a stacking conflict (lines 657–693); the tool persists it (`advanced-systems.ts`, lines 2268–2289). `settle_ecosystem_credits` then returns `NOT_VERIFIED`.

**Impact:** an agent that supplies incomplete evidence (e.g. omits `loggedActions`) loses the record and the registry fee; no retry with corrected evidence is possible.

**Fix:** keep the record `enrolled` on invalid evidence and return the reasons, or add a `reopen_ecosystem_enrollment`/reset path; only reject on an explicit final decision.

---

## F-11 (Low) — Idempotency signal masked by status ordering

**Stages:** 2, 5.

**Evidence:** `settleEcosystemTool` checks `record.status !== 'verified'` before `ecosystemCreditsSettled` (`advanced-systems.ts`, lines 2311–2316). Night settlement sets `status: 'expired'` (`financial-lifecycle.ts`, lines 291–294; `ecosystem-markets.ts`, line 897 + expiry map). A later explicit call returns `NOT_VERIFIED`, not `ALREADY_SETTLED`.

**Impact:** an agent cannot tell "already paid" from "never eligible".

**Fix:** check the marker/once key first and return `ALREADY_SETTLED` (with `settledYearIndex/settledDay`) before the status check.

---

## F-12 (Low) — Clawback basis is the hypothetical price, not the settled amount

**Stages:** 6 (context), 7.

**Evidence:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (lines 954–993) recomputes `paid = ecosystemCreditPaymentCents(program, creditsIssued)` and charges `2 × paid` on a permanence breach, regardless of whether the record was ever settled and regardless of the amount actually posted (frozen quote vs live price, F-09). Live caller: `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment` (lines 1743–1790).

**Impact:** cancelling an unsettled record charges a fine for credits never received; cancelling a quote-settled record charges 2× a different number than was paid.

**Fix:** derive the clawback basis from the ledger once key (the actual settled posting), and return zero (or a separate cancellation fee) when the record was never settled.

---

## Summary

| ID | Severity | One line |
|---|---|---|
| F-01 | High | Night auto-settlement unreachable in 365-day season |
| F-02 | Medium | Verified credits expired unpaid; quote fallback defeated by pass order |
| F-03 | Medium | Unguarded duplicate enrollment tool; double fee, bricked record |
| F-05 | Medium | Settled records still shown as verified/settle-able |
| F-06 | Medium | Self-attested practice evidence can earn credits |
| F-04 | Low | Lifecycle marker/notice without a ledger posting |
| F-07 | Low | Note-only marker blocks payment; typed-only marker miscounted |
| F-08 | Low | Multi-year re-verification can never settle later years |
| F-09 | Low | Two settlement price sources under one once key |
| F-10 | Low | Failed verification is terminal |
| F-11 | Low | `NOT_VERIFIED` masks `ALREADY_SETTLED` |
| F-12 | Low | Clawback priced from hypothetical, not settled, amount |
