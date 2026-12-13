# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 0, Low 3.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**. No double-credit of an ecosystem credit was found across the explicit settlement tool and the two Night auto-settlement paths.

## E-01 (Low) Explicit settlement writes only the note marker, not the typed settlement fields

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits` (2151 guard, 2189 marker); `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (360-367); `src/farmbench/engine/financial-lifecycle.ts` (249-252, 292); `src/farmbench/engine/ecosystem-markets.ts` (725-728).
- Why: the guard treats `settledYearIndex`/`settledDay` **or** the note as settled, but the explicit tool writes only `note: 'credits settled'` and keeps `status: 'verified'`. The Night paths write the note (and one writes the typed fields). `lat.md/marketing-channels.md#Ecosystem markets` states the typed fields are stamped alongside the note. A future path that checks only the typed fields would miss an explicit settlement and could pay twice.
- Exact fix: stamp `settledYearIndex`/`settledDay` in the explicit tool too (or reduce the guard to the note alone and document it as the single marker). Add a `postLedgerEntry` once key (`ecosystem:<recordId>`) so the ledger itself enforces at-most-once, mirroring `settleEnergyContracts`.
- Regression: positive - settle explicitly, then run both Night passes, assert exactly one ledger posting and one marker; negative - a normal settle path is unchanged.

## E-02 (Low) Enterprise-status readout still values a settled record

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts` (303); `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (773-782); contrast `#ecosystemCreditsNavCents` (586-596) and `src/farmbench/engine/scoring.ts` (306-316).
- Why: `ecosystemNavCents` returns the payment for any `verified` record; the scored fold filters settled records first. After explicit settlement (status stays `verified`), `get_enterprise_status` shows a credit value that scoring has already excluded, so the agent sees a stale NAV contribution.
- Exact fix: apply the same `ecosystemCreditsSettled` filter in the status projection (or set `status: 'expired'` on settlement).
- Regression: positive - a settled record reports 0 in status; negative - an unsettled verified record reports its credit value.

## E-03 (Low) Two Night passes price and name the same settlement differently

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/financial-lifecycle.ts` (249-292) vs `src/farmbench/engine/ecosystem-markets.ts` (682-728); notices at `financial-lifecycle.ts:284-290` and `ecosystem-markets.ts:706-716`.
- Why: Path A pays `ecosystemCreditPaymentCents(program, creditsIssued)` and requires the optional program list; Path B pays the persisted `settlementQuoteCents`. The quote is derived from the same formula at verification, but nothing reconciles them if a rate changes mid-season, and the two notices use different id keys (`NOTICE-ECOSYSTEM-SETTLED-<id>` vs `NOTICE-ECOSYSTEM-SETTLED-<id>-<year>`), defeating dedupe-by-id across paths.
- Exact fix: one settlement owner (the other pass only expires), one pricing helper, one notice id.
- Regression: positive - settling after a rate change yields the same amount from both entry points; negative - one notice per record.

## Verified strengths (no finding)

- Marker checked before posting and written in the same state transition on all three payment paths.
- Re-verification preserves the marker (`ecosystem-markets.ts:370+` spreads the record).
- Scored NAV excludes settled records (`ecosystem-markets.ts:591-596`, `scoring.ts:306-316`).
- Cash is re-read from the ledger after each ecosystem posting.
