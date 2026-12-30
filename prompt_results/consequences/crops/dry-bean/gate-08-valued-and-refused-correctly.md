# Gate 8 — Valued and refused correctly

**Verdict: Partially functional (source-verified).**

Every buyer outlet consumes the same persisted truth through
`settledLotPriceCents` → `cropQualityRefusal` → `dryBeanDockCentsPerLb`.
Severe moisture (>22%), sample grade and the mycotoxin sample cap price at
every outlet; a caller label cannot upgrade a lot. Two gaps:

- **F2 (High)** — the splits / foreign-material dock rows and the
  `DRY_BEAN_REFUSAL_SPLITS_PCT` / `DRY_BEAN_REFUSAL_FM_PCT` refusals have no
  writer, so they never fire.
- **F1 (Critical)** — the `heat_damaged` grade and its 0.30 discount have no
  reachable writer for dry bean (`dry_batch` refuses the lb lot), so an
  overheated-dryer lot cannot actually occur.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `sell_spot`, `settle_elevator`, channel sale (`market-channels.ts`), `settle_specialty_contract`, `sell_grain`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `markets-tool-sell-spot.ts#sellSpot`, `logistics.ts#settle_elevator`, `market-channels.ts`, `markets-specialty.ts#settleSpecialtyContract`. |
| Engine mutation | none — pricing/refusal is read + ledger. |
| Scheduler / Night caller | sale tool invocation. |
| Persisted state | `inventory[]` lot (`moisturePct`, `grade`, `valueCents`, `wetHoldingHours`, `donRiskPct`); `ledger` cash + realized loss. |
| Observation / alert | `settledLotPriceCents` return (`grade`, `payableCents`, `CROP_QUALITY_REFUSED`); `get_storage_status`. |
| Recovery action | `dry_batch` (blocked, F1), `dispose_refused_lot`. |
| Buyer / disposal gate | `market-sale-paths.ts#cropQualityRefusal`, `#settledLotPriceCents`, `engine/elevator.ts#buildSettlementTicket`, `food-safety.ts#disposeRefusedLot`. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`. |
| Source symbols | `crop-quality.ts#dryBeanDockCentsPerLb`, `#DRY_BEAN_SEVERE_MOISTURE_PCT`, `#DRY_BEAN_REFUSAL_SPLITS_PCT`, `#DRY_BEAN_REFUSAL_FM_PCT`, `#cropQualityRefusal`, `#settlementGradeCapForLot`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; `grade-discounts.ts#GRADE_DISCOUNTS`; `market-sale-paths.ts#settledLotPriceCents`. |
| Evidence class | source-verified |

## Outlet matrix

`markets/markets.json` includes `dry_bean` in all four outlet channels
(`spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` — the last requires
`local_csa` certification). All of them price via `settledLotPriceCents`.

| Condition | `spot_elevator` | `coop_contract` | `food_hub` | `direct_csa` |
|---|---|---|---|---|
| Moisture > 22% | `CROP_QUALITY_REFUSED` (zeroPayable) | same | same | same |
| Grade `sample` | 0.15 discount | same | same | same |
| Grade `US No. 2` | 0.02 | same | same | same |
| Mycotoxin risk ≥ 50 | sample cap (`settlementGradeCapForLot`) | same | same | same |
| Grade `heat_damaged` | unreachable (F1) | — | — | — |
| splits > 10% / FM > 6% | unreachable (F2) | — | — | — |

## Anti-laundering

- `cropQualityRefusal` derives from persisted moisture/grade, not a caller
  price; no caller argument can set `splitsPct`/`foreignMaterialPct` (no
  writer, F2) and none can set a grade above `sample` when the persisted
  moisture is >22 (refusal is `zeroPayable`).
- Lot split/move cannot upgrade: `move` refuses lb lots into bu bins (F1) and
  `settledLotPriceCents` reads the lot's own fields.
- The `direct_csa` premium (22%) and `food_hub` premium (8%) use the same
  graded settlement price; a premium channel does **not** bypass refusal.
- Donation/feed diversion: `dispose_refused_lot` posts once and removes the
  saleable lot (`food-safety.ts`).
