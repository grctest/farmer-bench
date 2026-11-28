# Findings and fixes — `river_bottom_80 (River bottom 80)`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding has an exact fix and a positive/negative regression pair.

## F-01 — Module-private constants cited as public symbols (Low)

`SOIL_QUALITY_CENTS_PER_ACRE` (scoring.ts:251), `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` and `COMMODITY_CYCLE_MIN/MAX` (lease-engine.ts:640-644) are live but declared `const` and not exported.
- **Fix.** Export them or document them as internal constants in the design docs.
- **Positive regression.** A provider can read the published constant via the public API.
- **Negative regression.** No doc claims an importable symbol that is private.

## F-02 — Stale 'advisory-only / no live caller' note (Medium)

The scope guardrail claims several helpers have no live caller. Current source shows live callers for all of them (see Resolved section): quoting in registry/observability.ts and settlement in registry/leases.ts / lending-night.ts / financial-lifecycle.ts.
- **Fix.** Update the note to 'live in quoting/settlement' and link the exact callers.
- **Positive regression.** Symbol-reference check lists a caller for each helper.
- **Negative regression.** No audit marks a live helper dead.

## F-03 — Parcel-attributable profit unverified (Low)

No fixed-seed counterfactual in source isolates this parcel; the scripted reference is whole-farm and marks all three published seeds unprofitable.
- **Fix.** Add a dated probe artifact with explicit parcel attribution.
- **Positive regression.** Probe reports parcel-level margin and NAV change.
- **Negative regression.** No scripted reference profit is presented as entity profit.

## F-04 — Prompt 'lease or purchase' premise only partly backed (Low)

`parcels.json` gives `river_bottom_80` `annual_rent_cents_per_acre: null` and `purchase_price_cents_per_acre: 520000`; unlike home_place_40 it has no starting lease or catalog rent price, so any lease must be engine-derived.
- **Fix.** Disclose the purchase-only catalog basis (or add a rent row) in the prompt/docs.
- **Positive regression.** Docs state the correct acquisition basis.
- **Negative regression.** No audit assumes a catalog rent row that does not exist.

## Resolved / now-fixed (verified this re-run)

**Confirmed live (source-verified pass):** `expireRentRenegotiations` (lease-engine.ts:1358, live via financial-lifecycle.ts:343) transitions pending→expired; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (leases.ts:15,52) are called by lease-engine.ts:1193,1240 and registry/leases.ts:187-188. These are **not** dead/advisory-only. Also confirmed with live callers: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` (parcel-transfers.ts:248,274,284 → registry/observability.ts:552-560); `cropShareSettlementCents` (leases.ts:34 → registry/leases.ts:1363); `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` (lease-engine.ts:552,579 → registry/leases.ts:1578,1592).

## Non-findings (source-verified PASS)

Where the stage bodies show no open finding, the applicable gates pass in current source: ordering/quote/lead/deposit, stock caps, delivery/lot creation, cross-crop identity gate, settlement, observation and invariant coverage. No money-mint or harness-crash path was found in the audited seam.
