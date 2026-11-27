# Findings and fixes — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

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
- **Positive regression.** In-window application gets full 1.12 / 1.05.
- **Negative regression.** Out-of-window application gets a distinct code and reduced effect.

## F-04 — Enabling-tool string drift (Low)
`amendmentAlerts` emits `apply_amendment`; registered name is `apply_soil_amendment`.
- **Fix.** Emit the registered name (soil-amendments.ts:279,288).
- **Positive regression.** `findTool(alert.enablingTool)` resolves.
- **Negative regression.** No alert advertises an unregistered name.

## F-05 — Stacking cap makes the two biologicals mutually shadowed at scale (Low)
`MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (soil-amendments.ts:71) caps 1.12 × 1.05 = 1.176 close to the ceiling, so stacking both biologicals with any third amendment silently flattens.
- **Fix.** Publish the cap in `get_amendment_status` so the agent sees the binding constraint.
- **Positive regression.** Status reports the pre-cap and post-cap factors.
- **Negative regression.** No agent can infer an uncapped 1.12 × 1.05 × … benefit.

## Non-findings
Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once posting, non-destructive rejection, live Night effect, wired alerts, invariant hub. No money-mint or harness-crash path found.
