# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile source-level 365-day ownership/lease of `river_bottom_80` (purchase or rent, closing, tile/amenity investment, rent/revenue, sale/renewal); repeat a second season for soil/history/zone/tenure persistence and `assertStateInvariants`.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Invariant hub | `assertStateInvariants` runs `STATE_INVARIANT_DOMAINS` (land, lease rent obligations, drainage, realism zones, history, soil, etc.) | `state/invariants.ts` | source-verified |
| Land invariant | owned parcel must carry `marketValueCents`; leased parcel cannot carry mortgage | `state/invariants.ts#assertLand` | source-verified |
| Lease invariant | fixed lease installments must be positive and sum to annual rent | `state/invariants.ts#assertLeaseRentObligations` | source-verified |
| Drainage invariant | fractions, tile bounds, condition ≤1, trafficabilityGain ≤0.25 | `state/invariants-extra.ts#assertDrainageState` | source-verified |
| Zone invariant | 1..6 zones, unique ids, acre sum ≤ field.acres + 0.01, yield potential 0..200 | `state/invariants-advanced-systems.ts#assertRealismContracts` | source-verified |
| History invariant | ≤4 seasons, sorted, unique (cropId, yearIndex) | `state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| NAV scoring | `computeNav`/`computeDetailedNav`/`forcedLiquidationBreakdown` | `engine/scoring.ts` | source-verified |
| Year boundary | year index increments; history keeps 4 years; tenancy persists; renewal runs at day 185 | `lease-engine.ts`, `field-history.ts` | source-verified |
| Reconciliation data | No per-parcel P&L report exists (`computeDetailedNav` reports zone/lot/head, not parcel) → L-03 | source-verified (gap) |
| Economic evidence | none | no runtime probe | not established |

## Source-level reconciliation (arithmetic only — not a probe)

- Buy: 80 × 520,000 = 41,600,000c + 2% closing 832,000c = 42,432,000c cash (or 8,486,400c minimum down payment at 80% LTV).
- Owned NAV: 42,432,000c in `land`; soil-quality NAV adjustment is recomputed per tick from soil state (neutral at opening).
- Tile: install at 95,000¢/acre = 7,600,000c (default design), posted to `structures`.
- Sale at year 0: 42,432,000c quote − 848,640c closing = 41,583,360c net; gain 0; round-trip cost 1,680,640c.
- Rent auction: reserve 17,805¢/acre → annual rent 1,424,400c (first installment 712,200c posted at settlement in year 0; second installment day 215 already passed).
- Repeat season: `fieldHistory` bounded at 4 years; `zoneHistories`/tenure/soil persist; land NAV recomputed each read. No obvious impossibility found in source, but no fixed-seed 365-day run was executed, so no profit claim is made.

## Status

**Technical: partial.** Invariants cover land, lease, drainage, zones and history; the main data gap is a per-parcel P&L reconciliation (L-03) and RB-01 (missing features/setbacks on acquisition). **Economic: not established** — no probe was run; do not infer profitability from the scripted reference or from source arithmetic.

## Repeatability risks (source-derived)

1. `river_bottom_80` is absent from the opening state; an agent must discover the auction or `buy_land` — discovery exists (stage 1/9), but a season that never acquires the parcel has zero evidence of its economics.
2. RB-01 changes the field's state after acquisition, so a second-season continuation carries a field with no `flood_risk` feature/setbacks.
3. `zoneHistories` mirror lag (L-04) can make the second-season rotation feed differ from the field-level history until the mirror catches up.
