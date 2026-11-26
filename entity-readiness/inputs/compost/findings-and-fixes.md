# Findings and fixes — `compost`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Compost is engine-only: no catalog SKU, inventory, lead time or `order_input` path |
| Medium | F-02 | Price is a hard-coded engine constant, not catalog/state-index derived |
| Medium | F-03 | No over-application/stale waste penalty; stacking capped only at 1.2 |
| Medium | F-04 | No amendment expiry/uptake alert in daily observation |
| Medium | F-05 | Duplicate application is chargeable with no idempotency key |
| Low | F-06 | Application mutates a record, not `field.soil` directly; soil N reaches only via agronomy |

## F-01 (High) — Engine-only identity, no purchase loop

**Evidence.** `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:14`; `soil_amendment.json` contains only `lime`; `applySoilAmendment:99` has no inventory mutation.

**Exact fix.** Register compost (and the other profiles) as catalog products with validated price/units and route purchase through `placeInputOrder` with delivered inventory, or explicitly document the engine-profile seam as a distinct non-catalog loop in `lat.md/catalog-domains.md` and `lat.md/crops.md`.

**Regression — positive.** `order_input` with `product: compost` resolves a catalog SKU and delivers inventory before application.

**Regression — negative.** Application without delivered inventory returns `INSUFFICIENT_INVENTORY`.

## F-02 (Medium) — Engine-constant price

**Evidence.** `soil-amendments.ts:18` `costCentsPerAcre: 4200`; charge at :114-117; no `price_index` or supplier policy.

**Exact fix.** Move price into catalog with `price_index` and supplier provenance; read it from catalog context in the tool handler.

**Regression — positive.** A catalog price change flows to the posted charge.

**Regression — negative.** A caller-supplied price argument is rejected with `VALIDATION_ERROR`.

## F-03 (Medium) — No misuse penalty

**Evidence.** `soil-amendments.ts:163-204` returns only neutral/beneficial factors; no burn/leach path; extra records past 1.2 uptake are charged with no effect.

**Exact fix.** Add a diminishing-return or waste penalty when stacked uptake hits the cap or when applied outside a crop window, with an observable notice.

**Regression — positive.** A sixth stacked application returns a waste notice and no extra uptake.

**Regression — negative.** A single in-window application earns the full 1.04 uptake.

## F-04 (Medium) — No proactive expiry alert

**Evidence.** `observe.ts:707` exposes only `amendmentCount`; `observe-alerts.ts` has no amendment kind.

**Exact fix.** Add an `amendment_expiry` alert sourced from `field.amendments[].untilDay` with `enablingTool: 'apply_soil_amendment'`.

**Regression — positive.** A near-expiry record produces an alert naming the enabling tool.

**Regression — negative.** A field with no records emits no amendment alert.

## F-05 (Medium) — Duplicate application chargeable

**Evidence.** `applySoilAmendment:110-146` appends a new record with id derived from record count; no dedupe key.

**Exact fix.** Reject a second active application of the same `amendmentId` on the same field/day with `DUPLICATE_APPLICATION`.

**Regression — positive.** First application posts once; second same-day returns `DUPLICATE_APPLICATION` with no posting.

**Regression — negative.** A different amendment on the same day still books.

## F-06 (Low) — Indirect soil mutation

**Evidence.** `applySoilAmendment:99-160` does not call `applyNutrients`; soil N arrives via `agronomy.ts:812-820`.

**Exact fix.** Document the record→agronomy seam as the amendment authority and ensure `get_amendment_status` reports the N-credit-per-tick, not only the lifetime credit.

**Regression — positive.** Active compost record increases soil N across nights and raises quality.

**Regression — negative.** Expired record leaves soil N and quality unchanged.
