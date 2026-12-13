# Findings and fixes - ecosystem-credit-sale farmer (prompt 56)

Severity: high = value flow unreachable/wrong; medium = reachable but wrong or lossy; low = polish/consistency. Source-only run; runtime not re-probed.

Counts: **1 high, 2 medium, 3 low, 1 informational.**

## High

### F1 - Clawback is advisory only: no cash debit, no standing change, no tool

- Evidence: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (`:785`) and `#cancelEcosystemEnrollmentRecord` (`:602`) are pure; the only consumer is `#ecosystemPendingClawbackCents` (`:844`) in `get_ecosystem_markets` (`tools/registry/advanced-systems.ts:307`). `advanced-systems.ts` registers only `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `get_ecosystem_markets`; no `buyerStanding`/counterparty call exists in `ecosystem-markets.ts`.
- Impact: a permanence breach or reversal never recovers paid credits and never affects standing; the preview advertises a liability that cannot be settled.
- Fix: register `cancel_ecosystem_enrollment` calling `cancelEcosystemEnrollmentRecord`, post `other_income` debit / `cash` credit for `clawbackCents` (or an `accounts_payable` leg when cash is short), stamp a once key (`ecosystem-clawback:<record>:<year>`), and record a reputation/standing hit through the existing standing authority if a buyer is intended.

## Medium

### F2 - A settled record can never settle again after later-year re-verification

- Evidence: `settle_ecosystem_credits` (`advanced-systems.ts:2160`) and both auto paths check `note === 'credits settled'`; `verifyEcosystemCredits`/`verifyEcosystemCreditsForYear` spread the record and preserve `note` while overwriting `creditsIssued` (`ecosystem-markets.ts:369-406`, `:484-493`). `ecosystemCreditsSettled` (`:360`) also hides the record from NAV.
- Impact: on a multi-year contract, year-2 credits can be verified but never paid and never scored.
- Fix: make settlement stamps per-verification (use `settledYearIndex`/`settledDay` compared to `lastVerificationYearIndex`, or clear `note` when new credits are issued) instead of a permanent note.

### F4 - `get_ecosystem_markets` NAV double-counts settled credits

- Evidence: `advanced-systems.ts:303` calls `ecosystemNavCents(record, program)` for every verified record, while scoring uses `ecosystemCreditsNavCents` (`ecosystem-markets.ts:582`) which filters `!ecosystemCreditsSettled`.
- Impact: after a manual or auto sale, the read tool still reports the credit NAV next to the cash, overstating total assets; the observation/scoring disagree with the tool.
- Fix: export `ecosystemCreditsSettled` and filter settled records in the read tool (or call `ecosystemCreditsNavCents` per record).

## Low

### F3 - Observation hardcodes payment and evidence fields to zero

- Evidence: `observe-views.ts:1365-1366` sets `settlementQuoteCents: 0` and `evidenceLogged: 0` although the record carries `settlementQuoteCents` and verification/evidence state.
- Impact: an agent cannot see the sale term or evidence status before selling.
- Fix: project `record.settlementQuoteCents ?? 0`, and an evidence status from `lastVerificationYearIndex`/`rejectionReason`.

### F5 - Manual settlement does not stamp typed settlement fields

- Evidence: `settle_ecosystem_credits` stores only `note: 'credits settled'` (`advanced-systems.ts:2203`); `lat.md/marketing-channels.md:69` says settlement stamps typed year/day fields alongside the note.
- Impact: readouts that key on `settledYearIndex`/`settledDay` cannot date a manual sale; dedupe still works via the note.
- Fix: stamp `settledYearIndex`/`settledDay` in the manual tool, matching the auto path.

### F6 - Two auto-settlement paths with different price bases

- Evidence: `expireEcosystemRecordsForState` pays `settlementQuoteCents` (`ecosystem-markets.ts:691-696`); `advanceFinancialLifecycles` recomputes from the catalog (`financial-lifecycle.ts:257`). Both run nightly (`compliance.ts:319`; `finance/lifecycle-night.ts:39`).
- Impact: no double pay (note dedupe), but if a verified record lacks a quote the compliance sweep can mark it expired unpaid and the lifecycle sweep then skips it.
- Fix: use one settlement authority (the quote or the catalog price) in both sweeps, and only expire after a successful payment or an explicit zero-payment decision.

## Informational

- **F7 - No buyer standing exists for ecosystem credits.** The sale has no counterparty, so the prompt's "reduce buyer standing" cannot happen; if buyer standing is desired, a named buyer/registry entity must be added to the record and settled through the standing authority.
