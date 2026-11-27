# Findings and fixes — `river_bottom_80 (River bottom 80)`

## F-01 — Module-private constants cited as public symbols (Low)
`SOIL_QUALITY_CENTS_PER_ACRE` (scoring.ts:251), `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` and `COMMODITY_CYCLE_MIN/MAX` (lease-engine.ts:639-643) are live but not exported.
- **Fix.** Export them or document them as internal constants in the design docs.
- **Positive regression.** A provider can read the published constant via the public API.
- **Negative regression.** No doc claims an importable symbol that is private.

## F-02 — Stale "advisory-only / no live caller" note (Medium)
The scope guardrail claims `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` (parcel-transfers.ts:248,274,284), `cropShareSettlementCents` (leases.ts:34), `leaseEarlyTerminationCents` / `leaseImprovementCompensationCents` (lease-engine.ts:551,578) have no live caller. Current source shows live callers: observability.ts:546-554 quotes the first three; lease-engine.ts and lending-night.ts call the lease helpers.
- **Fix.** Update the note to "live in quoting/settlement" and link the exact callers.
- **Positive regression.** Symbol-reference check lists a caller for each helper.
- **Negative regression.** No audit marks a live helper dead.

## F-03 — Parcel-attributable profit unverified (Low, evidence gap)
No fixed-seed counterfactual in source isolates this parcel.
- **Fix.** Add a dated probe artifact with explicit parcel attribution.
- **Positive regression.** Probe reports parcel-level margin and NAV change.
- **Negative regression.** No scripted reference profit is presented as entity profit.

## Non-findings
Parcel catalog identity, tenure settlement, lease timing, soil/trafficability, rotation memory, zones, drainage, auction reserve, observation, lien-guarded sale and invariant coverage are source-live. The source-current note on `expireRentRenegotiations` / `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` was confirmed live.
