# Stage 12 — Profit, invariants and repeatability

## Scope

A source-derived 365-day ownership path, second-season persistence, invariant coverage and separate technical/economic conclusions.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. No fixed-seed dispatcher run was executed; all numbers below are source-derived arithmetic under that stated frame, not runtime results.

## Source-derived 365-day ownership path

| Day / action | Source-derived effect | Exact source | Class |
|---|---|---|---|
| Day 1: file acreage report | No cash; records a timely current-year report. | `file_acreage_report` (`tools/registry/finance.ts`) | source-verified |
| Day 1: `buy_land crp_ready_strip_35` | Cash −6,426,000¢; owned parcel market value +6,426,000¢; closing cost 126,000¢; starting cash 10,000,000¢ leaves 3,574,000¢. | `buy_land`, `parcelClosingCostsCents`, `PARCEL_CLOSING_COST_PCT` | source-verified (arithmetic) |
| Day 1: `install_tile` | Cash −3,325,000¢ (35 × 95,000); tile NAV +3,325,000¢ before condition decay; cash leaves 249,000¢. | `install_tile`, `DEFAULT_TILE_SYSTEM` | source-verified (arithmetic) |
| Day 1: `enroll_crp` | No cash posting in the handler; persists `crp:crp_ready_strip_35`; returns 936,250¢ annual quote and `nextPaymentDay: 275`. | `enroll_crp`, `crpAnnualPaymentCents` | source-verified |
| Day 200: Night | In current source the rental posts **936,250¢** on day 200 because of the legacy OR. Cash becomes 1,185,250¢. The advertised day-275 sweep is then suppressed. | `crpRentalNight`, `CRP_PAYMENT_DAY` | source-verified |
| Year-end NAV contribution (ignoring other farm effects) | Owned land ≈6,426,000¢; tile ≈3,325,000¢ less tile wear; soil-quality adjustment ≈−104,386¢ (0.627193 factor); no CRP-specific NAV bucket. | `computeNav`, `computeDetailedNav`, `environmentalQualityBreakdown`, `fieldTileValueCents` | source-verified (arithmetic) |
| Day 366 sale (if chosen) | Revalued quote 6,426,000 × 1.03 = 6,618,780¢; 2% closing 132,376¢; net cash 6,486,404¢; capital gain 192,780¢ relative to 6,426,000¢ basis before mortgage payoff. | `sell_land`, `revaluedLandQuoteCents`, `parcelSaleNetCashCents` | source-verified (arithmetic) |

The CRP quote is 14.57% of the direct purchase price (936,250 / 6,426,000) in this source-derived arithmetic, but this is **not** an economic-viability finding: the day-200 bug, the breach loophole and the late-lease rent gap distort both cash timing and comparability, and no fixed-seed run was performed.

## Repeatability and invariants

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Parcel/tenure persistence | Pass | The owned parcel, fields, soil, drainage, history and zones are part of `FarmState` and are copied across ticks. | source-verified |
| Soil-history-zone persistence | Pass | `withFieldHistory`/`withFieldZoneHistories` persist bounded 4-season data; zone history is mirrored at completion; `assertSoils`, `assertDrainageState`, `assertHistoryAndGradedLots` are reached from `assertStateInvariants`. | source-verified |
| Lease/notice persistence | Pass with defect | The lease record and notice markers persist; the late-creation rent gap remains CRP-04. | source-verified |
| CRP persistence / breach | Partial | The `crp:` application persists and the Night rental is live, but the payment-day and breach evidence gaps (CRP-02/03) mean a second-season run cannot be trusted to enforce the same obligations without repair. | source-verified |
| Invariant reconciliation | Partial | `assertStateInvariants` runs land, leases, soils, drainage, programs, history and zones; `assertLand` does not reconcile the parcel mortgage to its term loan or assert persisted parcel features (L-06). | source-verified |
| Fixed-seed second season | **Not runtime-probed** | State seams are structurally persistent, but no 365-day or second-season dispatcher path was executed; `bun test`, the full check chain and a live provider were intentionally not run. | source-verified / no runtime claim |

## Outcome

**Technical support: partial.** The entity is implemented end to end in source, but CRP-01 through CRP-04 and CRP-07 are material defects in the financial/compliance loop, and `get_field_status` does not yet disclose all relevant CRP state.

**Economic viability: not established.** Source arithmetic shows a strong stated CRP rental relative to the catalog price, but it is not a runtime result, and the known timing/breach/rent exploits mean the arithmetic cannot support a profitability claim for this entity.

## Findings referenced

CRP-01, CRP-02, CRP-03, CRP-04, CRP-07, CRP-09, L-06.
