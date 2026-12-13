# Findings and fixes - crops-only farmer

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, `standard` ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money
mint), High (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent friction),
Low (localized schema/document/helper drift).

## F-CRO-01 - `sell_spot` guards one lot but settles another

- **Severity:** High (lien invariant bypassed on the main grain outlet)
- **Location:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:222-240`
  (guard resolves the first lot of the crop when no lotId is passed) versus
  `:403-417` (delivery-preferred lot selection) and `:752-776` (`sellSpotLot(lot.id)`).
- **Why it matters:** if the first same-crop lot is unpledged and a later destination lot is pledged, `lienSaleGuard` passes and the pledged lot is sold without a release.
- **Fix:** resolve the settlement lot once and run every gate on that exact id.
- **Regression scenarios:**
  - Positive: any pledged lot is refused with `SALE_REQUIRES_LIEN_RELEASE`.
  - Negative: an unpledged lot remains sellable while another is pledged.

## F-CRO-02 - The reference crops-only year loses about two-thirds of NAV; no fixed-seed margin exists

- **Severity:** High (persona economic viability misleading)
- **Location:** `src/farmbench/runner/lifecycle-drivers.ts:315-325` (band floor lowered to 0.3; comment records ~0.35x), `:697-714` (band check).
- **Why it matters:** the project's own reference path for this persona ends near 0.35x opening NAV, and the response was to lower the acceptance floor, not to fix the economics. No fixed-seed crops-only margin reconciles the loss to crop operations versus opening fixed obligations (prior CRO-01 remains open).
- **Fix:** separate opening fixed obligations from crop enterprise P&L in the driver, rebalance, and add a fixed-seed reconciliation regression before accepting the band.
- **Regression scenarios:**
  - Positive: a 365-day crops-only run reconciles cash + receivables + inventory + NAV and ends at or above the floor.
  - Negative: the band must not be lowered again to pass.

## F-CRO-03 - Zone/VRI precision crop management requires `realism_v1`

- **Severity:** Medium (advertised precision capability unavailable in standard runs)
- **Location:** `src/farmbench/engine/spatial/grid-tick.ts:1-30` (gridRef attached only under realism_v1), `:347-351` (`gridTickEnabled` requires gridRef + zones); `src/farmbench/engine/scenario.ts:240-300` (zones attached unconditionally at opening).
- **Why it matters:** zones exist in every run but the grid truth engine no-ops without `gridRef`, so per-cell agronomy (VRI, per-cell weather, LOD) is a realism-only feature while the product claims precision imagery and decision support generally (prior CRO-03).
- **Fix:** either enable the grid in `standard` for zone-bearing fields or document the realism-only scope in the readiness matrix and tests.
- **Regression scenarios:**
  - Positive: a standard run with zones processes grid cells or explicitly reports the feature as unavailable.
  - Negative: `standard` output remains bit-identical when no field has `gridRef`.

## F-CRO-04 - `cropSaleRedirectFor` derives the unit from the first lot

- **Severity:** Low (mixed-unit misrouting)
- **Location:** `src/farmbench/tools/registry/market-sale-redirect.ts:48-56`.
- **Why it matters:** with no lot id, a crop holding both bushel and pound lots is routed by `lots[0].unit`; a pound lot can be sent to the bushel-only elevator redirect.
- **Fix:** refuse or route per named lot when units are mixed.
- **Regression scenarios:**
  - Positive: a pound lot redirects to spot/direct, a bushel lot to spot/elevator.
  - Negative: a mixed inventory without a lot id does not silently choose the bushel path.

## F-CRO-05 - Harvest ceiling advisory is returned for refused or dropped orders

- **Severity:** Low (misleading result data)
- **Location:** `src/farmbench/tools/registry-work-orders.ts:2615-2635`.
- **Why it matters:** the advisory is merged into the result regardless of activation outcome, using `proposed` state and the last work order; a `CROP_SCOPE_MISMATCH` that dropped the order still gets a ceiling advisory.
- **Fix:** return the advisory only for `OK`/`QUEUED` with an extant order.
- **Regression scenarios:**
  - Positive: a completed harvest activation includes the ceiling advisory.
  - Negative: a refused activation includes no harvest advisory.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-CRO-01 | High | spot guard/settlement lot mismatch |
| F-CRO-02 | High | crops-only reference loses ~65% NAV |
| F-CRO-03 | Medium | zone/VRI realism-only |
| F-CRO-04 | Low | mixed-unit redirect |
| F-CRO-05 | Low | advisory after refusal |

Counts: Critical 0 · High 2 · Medium 1 · Low 2.

## Technical vs economic result

- **Technical support:** work orders, scheduling, harvest/storage rollback, lot integrity and the marketing price authority are real and shared. The spot guard mismatch and the mixed-unit redirect are technical defects.
- **Economic viability:** the reference crops-only path loses about two-thirds of NAV and no fixed-seed margin exists. Persona profitability is **not established**.
