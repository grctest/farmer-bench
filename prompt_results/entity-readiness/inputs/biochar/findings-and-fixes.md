# Findings and fixes — `biochar (Biochar, 9,800¢/acre)`

Severity: Critical (core loop/money mint), High (advertised capability dead), Medium (partial/hidden/friction), Low (local drift).

## F-01 — Duplicated price authority (Medium)
Engine constant (`soil-amendments.ts` profile) and catalog `soil_amendment.json` price are independent.
- **Fix.** Derive one from the other; have the handler read the catalog-validated price.
- **Positive regression.** Application charge equals catalog price × acres.
- **Negative regression.** Editing only the catalog price changes the application charge.

## F-02 — Catalog SKU has no inventory-consuming application (Medium)
`order_input` can mint a lot; `applySoilAmendment` never reads inventory.
- **Fix.** Add an inventory-consuming work order or remove the SKU.
- **Positive regression.** Ordered lot is decremented at application with no second debit.
- **Negative regression.** Applying without a lot gives a specific missing-inventory code.

## F-03 — No application-window/timing gate (Medium)
Any M/A/E day and any crop is accepted.
- **Fix.** Add `OUT_OF_WINDOW` code and efficacy haircut consumed by `amendmentUptakeFactor`.
- **Positive regression.** In-window application gets full 1.07.
- **Negative regression.** Out-of-window application gets a distinct code and reduced effect.

## F-04 — Enabling-tool string drift (Low)
`amendmentAlerts` emits `apply_amendment`; registered name is `apply_soil_amendment`.
- **Fix.** Emit the registered name (soil-amendments.ts:279,288).
- **Positive regression.** `findTool(alert.enablingTool)` resolves.
- **Negative regression.** No alert advertises an unregistered name.

## F-05 — N-amortization window uses capped `untilDay` (Low, latent)
`crop-nutrients.ts#amendmentNitrogenCreditPerTick` ends at `record.untilDay` (line 45) rather than the authored ordinal; harmless today because biochar `nitrogenCreditKgHa = 0` (soil-amendments.ts:41) but latent for a future long-duration N profile.
- **Fix.** Use `amendmentEndOrdinal(record)` and `amendmentDurationDays(record)` for both bounds.
- **Positive regression.** A 730-day N-bearing profile applied on day 100 delivers its full published credit.
- **Negative regression.** No credit leaks past the authored end or double-counts across the year boundary.

## Non-findings
Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once posting, non-destructive rejection, live Night effect, wired alerts, invariant hub. No money-mint or harness-crash path found.
