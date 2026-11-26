# Findings and fixes — `biochar`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Advertised 730-day duration truncated by `min(730, day + 730)` |
| High | F-02 | Biochar is engine-only: no catalog SKU, inventory, lead time or `order_input` path |
| Medium | F-03 | Price is a hard-coded engine constant, not catalog/state-index derived |
| Medium | F-04 | No over-application/stale waste penalty; stacking capped only at 1.2 |
| Medium | F-05 | No amendment expiry/uptake alert in daily observation |
| Medium | F-06 | Duplicate application is chargeable with no idempotency key |
| Low | F-07 | 730-day benefit cannot fully mature within the 365-day scored horizon |

## F-01 (High) — Duration truncated by absolute cap

**Evidence.** `src/farmbench/engine/soil-amendments.ts:123` sets `untilDay = Math.min(730, clock.day + profile.persistenceDays)`. A biochar applied on day 100 expires at day 730 — 630 days, not 730. `untilYearIndex` (:130) carries it into the next year but cannot extend past the capped day.

**Exact fix.** Store `durationDays` on the record and compute expiry from `appliedYearIndex*365 + appliedDay + durationDays`, with a separate invariant cap on absolute span; or raise the persisted cap for long-duration profiles with an explicit year-index arithmetic.

**Regression — positive.** Apply biochar on day 100 and assert the record is active through day 100+730 (next year frame).

**Regression — negative.** Assert an expired record returns neutral uptake/water factors and no N credit.

## F-02 (High) — Engine-only identity, no purchase loop

**Evidence.** `AMENDMENT_PROFILES:24-32`; `soil_amendment.json` contains only `lime`; `applySoilAmendment:99` has no inventory mutation.

**Exact fix.** Register biochar as a catalog product with validated price/units and route purchase through `placeInputOrder` with delivered inventory, or document the engine-profile seam as a distinct non-catalog loop.

**Regression — positive.** `order_input` with `product: biochar` resolves a catalog SKU and delivers inventory.

**Regression — negative.** Application without inventory returns `INSUFFICIENT_INVENTORY`.

## F-03 (Medium) — Engine-constant price

**Evidence.** `soil-amendments.ts:27` `costCentsPerAcre: 9800`; charge at :114-117; no price index/supplier.

**Exact fix.** Move price into the catalog with `price_index`/provenance and read from catalog context in the handler.

**Regression — positive.** A catalog price change flows to the posted charge.

**Regression — negative.** A caller-supplied price is rejected.

## F-04 (Medium) — No misuse penalty

**Evidence.** `soil-amendments.ts:163-190` returns only beneficial factors; extra records past 1.2 uptake are charged with no effect.

**Exact fix.** Add diminishing returns or a waste notice when stacking hits the cap or application is outside a window.

**Regression — positive.** A sixth stacked application returns a waste notice with no extra uptake.

**Regression — negative.** A single in-window application earns the full 1.07 uptake.

## F-05 (Medium) — No proactive expiry alert

**Evidence.** `observe.ts:707` exposes only `amendmentCount`; `observe-alerts.ts` has no amendment kind.

**Exact fix.** Add an `amendment_expiry` alert from `field.amendments[].untilDay`/`untilYearIndex` with `enablingTool: 'apply_soil_amendment'`.

**Regression — positive.** A near-expiry multi-year record produces an alert naming the tool.

**Regression — negative.** A field with no records emits no amendment alert.

## F-06 (Medium) — Duplicate application chargeable

**Evidence.** `applySoilAmendment:110-146` appends a new record each call with no dedupe key.

**Exact fix.** Reject a second active same-profile application on the same field/day with `DUPLICATE_APPLICATION`.

**Regression — positive.** First application posts once; second same-day returns `DUPLICATE_APPLICATION` with no posting.

**Regression — negative.** A different amendment on the same day books.

## F-07 (Low) — Horizon mismatch

**Evidence.** Profile `persistenceDays: 730`; horizon 365 days; no biochar lens in the reference artifact.

**Exact fix.** Add a paired careful/control biochar lens with a multi-year horizon and disclose the payback-beyond-horizon status.

**Regression — positive.** A two-year lens shows biochar value in year 2.

**Regression — negative.** A single-year lens shows cost without full benefit and no false profitability claim.
