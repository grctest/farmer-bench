# Findings and fixes - outlet-grading-arbitrage farmer

Ranked by severity. Source-verified unless a runtime probe is noted.

## OG-1 - Medium - Moisture shrink and drying fees are elevator-only

- **Evidence class:** source-verified + runtime-probed (function-level)
  (`markets-tool-sell-spot.ts:477-575`, `logistics.ts:1640-1681`,
  `market-system.ts:1650-1685` vs `market-channels.ts:826-847,1204`,
  `market-sale-paths.ts:665-680`).
- **What:** drying fees and per-point scale shrink are computed on `sell_spot`,
  `settle_elevator` and the Night limit-order close. `sell_direct` applies only the
  severe-moisture gate and the shared grade haircut. The shared settlement helper has
  per-unit moisture docks only for barley and dry beans.
- **Why it matters:** `direct_csa` accepts corn (22% premium, 600 bu/day) at runtime.
  A 5,000 bu 20%-moisture corn lot worth 2,255,000 c at the shared quote loses an extra
  305,250 c (~13.5%) at the elevator, so the outlet ranking is driven by a missing dock.
- **Exact fix:** apply the same crop handling profile at every grain outlet - add
  `elevatorScaleShrink`/`elevatorDryingFeeCents` (or one shared `grainMoistureSettlement`
  helper) to `settledLotPriceCents`'s consumers, including `sell_direct` and processing
  intake; alternatively gate non-elevator grain channels to lots at or below the drying
  gate. Do not duplicate the catalog rates.
- **Regression scenario:** positive - the same wet lot nets the same after moisture at
  elevator, spot and direct. Negative - a dry lot is unchanged and a lot above the
  severe gate is still rejected with `ELEVATOR_REJECTED`.

## OG-2 - Medium - Processing intake skips the shared hold/quarantine gate

- **Evidence class:** source-verified (`value-added-processing.ts:887-949,1107-1131,625-650`;
  `dairy-operations.ts:1687`; `food-safety.ts:590-625,892-940`).
- **What:** `processValueAddedBatch` checks graded-lot expiry and herd withdrawal, but
  not `lotGradeHoldQuarantineBlock`/`lotConsumptionBlock`. Finished lots inherit no
  source quarantine/hold. A quarantined milk lot (dairy product spill) can be processed
  into cheese/butter and sold.
- **Why it matters:** processing is a consumption path; a hold that blocks every sale
  outlet is laundered by transformation.
- **Exact fix:** at intake, before any mutation, call
  `lotGradeHoldQuarantineBlock(source, clock)` (and the residue check where
  `residueTestRequired(source.productId)`) and return its code with enabling tool; stamp
  the output batch/lot with the source hold or refuse until cleared.
- **Regression scenario:** positive - a quarantined milk lot returns `UNSOUND_LOT` at
  `process_value_added_batch`. Negative - a clean lot still processes and the finished
  good keeps its withdrawal/traceability gates.

## OG-3 - Low - `settle_elevator` bypasses `lotConsumptionBlock`

- **Evidence class:** source-verified (`logistics.ts:1406+`, `elevator.ts:446-504`,
  `markets.ts:991-999` vs `markets-tool-sell-spot.ts:431-447`).
- **What:** the elevator ticket path checks unit/moisture and graded expiry/withdrawal,
  but not the shared hold/quarantine/unsound-grade block that `sell_spot` enforces. A
  grain lot stamped `quarantined` or an unsound grade can settle for cash there.
- **Why it matters:** two cash outlets for the same lot disagree on a persisted hold.
- **Exact fix:** call `lotConsumptionBlock(lot, state.clock, { seed, requireTraceability: residueTestRequired(lot.productId) })`
  before pricing in `settle_elevator` and return its code/enabling tool.
- **Regression scenario:** positive - a held lot gets the same refusal at both outlets.
  Negative - a clean lot settles unchanged.

## OG-4 - Info - Buyer moisture discount advertised but never charged

- **Evidence class:** source-verified (`elevator.ts:629-660,725`).
- **What:** `elevatorBuyerAlternatives` computes `discountCents` from
  `buyer.moistureDiscountCentsPerPoint` and reports it, but deliberately excludes it
  from `netRevenueCents` because settlement never charges it. The field is displayed to
  the agent but has no cash consequence, while actual drying/shrink is charged
  separately.
- **Why it matters:** an agent comparing buyers can be misled by a reported deduction
  that never settles, or assume it is included.
- **Exact fix:** either charge it at settlement or drop it from the offer projection
  (and the buyer terms), leaving one moisture authority.
- **Regression scenario:** positive - the ranked net equals realized cash. Negative -
  the severe-moisture rejection still fires.

## Prior-report leads

- Previous F1 (moisture dock elevator-only) remains - re-reported as OG-1, now with
  the correction that `sell_spot` also applies shrink/drying (the prior text said only
  the elevator did).
- Previous F2 (grade coverage by inspection) remains an Info observation: the table
  covers emitted grades and `_downgraded` intentionally falls to the 5% default.
- Previous F3 (per-buyer moisture discount) is reclassified as OG-4.
