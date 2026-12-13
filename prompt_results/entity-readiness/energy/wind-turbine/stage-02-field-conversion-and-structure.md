# Stage 2 - Field conversion and structure

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `convertFieldToEnergy` for `wind` refuse an occupied field, post capital and the 10% liability once, create the structure and `energyUse`, and leave state untouched on failure?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy` (`markets`, `M/A/E`), order 131 (`diversification.ts:188`). |
| Schema | Closed hand-written schema: `technology`, `fieldId`/`field_id`, `acres`, `dry_run` (`:199-227`). |
| Handler | `:228-255`; `acres` forwarded only when a finite number. |
| Engine | `convertFieldToEnergy` (`diversified-enterprises.ts:639-801`). Guards: `cropStand` -> `FIELD_HAS_CROP` + `terminate_crop` (`:651`); `energyUse` -> `ALREADY_CONVERTED` (`:658`); cap (`:662`); cash -> `INSUFFICIENT_FUNDS` + `borrow_operating_line` (`:668`); once-key replay (`:704-712`). |
| Postings | Capital `equipment`/`cash` under `energy-capital:<lifecycle>` (`:713-722`); decommission `losses`/`accounts_payable` = `round(capital x 0.1)` under `decommission-book:<lifecycle>` (`:723-740`). Wind 1 acre: capital 1,400,000c, liability 140,000c, structure resale 840,000c. |
| Persisted state | `field.energyUse` (`:741-749`); structure `{ id, capacity: acres, capacityUnit: 'acres', condition: 100, resaleValueCents: 840,000 }` (`:756-766`); site row with `capacityKw = round(acres x 6)`, `performanceRatio: 0.35` (`:687-701`). |
| Invariants | `assertDiversifiedState`: cap, field exists, capacity <= 10,000 kW, PR <= 1, non-negative meter fields (`invariants-extra.ts:245-302`). |
| Observation | `get_enterprise_status` site rows; energy profit lever. |
| Ledger / NAV | Two balanced postings; cash re-derived from the ledger; structure and payable reach NAV (stage 7). |
| Exact symbols | `convertFieldToEnergy`, `energyConversionQuote`, `DIVERSIFIED_DECOMMISSION_SHARE`, `nextDiversifiedAssetId`, `decommissionBookingOnceKey`. |

## Trace

1. `energyConversionQuote` clamps `acres` to `[1, fieldAcres]` (`:186-193`) and derives capital/revenue from the catalog.
2. All refusals precede postings; a refusal returns the original state.
3. On success the field seam, structure and site are written together; agronomy skips crop development on `energyUse` (`agronomy.ts:1302`).
4. A second conversion of the same field is refused by `energyUse`; a ledger replay is refused by the once keys.

## What holds

- Once-only capital and liability postings; balanced ledger.
- Replay-safe, non-destructive refusals.
- Real structure seam that NAV and the sale guard both see (`structures.ts:119-128`).

## Gaps

- Occupancy is under-guarded: `perennialBlock`, `enterpriseUse`, fish pond, pasture lease, `intercrop`, `protectedStructure` are not checked, and `enroll_land_enterprise` accepts energy fields (`land-enterprises.ts:760`). EN-WIN-01.
- Staged conversion (`acres` < field size) still writes whole-field `energyUse`. EN-WIN-02.
- Reconversion after divestiture can collide with retired once keys (EN-WIN-12).

## Finding links

EN-WIN-01 (Medium), EN-WIN-02 (Medium), EN-WIN-12 (Low).
