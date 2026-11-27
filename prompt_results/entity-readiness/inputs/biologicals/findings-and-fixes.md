# Findings and fixes — `mycorrhizal_inoculant / seed_treatment`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | `seed_treatment` has no seed-lot or planting caller; it is a field-level uptake record |
| High | F-02 | Both biologicals are engine-only: no catalog SKU, inventory, lead time or `order_input` path |
| Medium | F-03 | Prices are hard-coded engine constants, not catalog/state-index derived |
| Medium | F-04 | No over-application/stale waste penalty; stacking capped only at 1.2 |
| Medium | F-05 | No amendment expiry/uptake alert in daily observation |
| Medium | F-06 | Duplicate application chargeable with no idempotency key |

## F-01 (High) — Seed treatment not seed-bound

**Evidence.** `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:42-50` is the only reference to `seed_treatment` anywhere in `src/`. The tool applies it to a `fieldId` (`tools/registry/soil-amendments.ts:29`), not to a seed lot; `plant_field` has no biological-treatment option.

**Exact fix.** Either add a seed-lot treatment seam (a `treatmentId` on `SeedLotState` set by `order_input`/a dedicated tool and read by `registry-work-order-planting.ts`) and reduce the field-record path to inoculants only, or rename the field profile to `biological_soil_treatment` so the label matches the mechanic.

**Regression — positive.** Order treated seed, plant it, and assert a germination/uptake benefit at settlement.

**Regression — negative.** Applying `seed_treatment` to a field with no treated seed produces no uptake benefit (or is rejected as mislabeled).

## F-02 (High) — Engine-only identity, no purchase loop

**Evidence.** `AMENDMENT_PROFILES:33-50`; `soil_amendment.json` contains only `lime`; `applySoilAmendment:99` has no inventory mutation.

**Exact fix.** Register both biologicals as catalog products with validated price/units and route purchase through `placeInputOrder`, or document the engine-profile seam explicitly in `lat.md/crops.md`/`catalog-domains.md`.

**Regression — positive.** `order_input` with a biological product id resolves a catalog SKU and delivers inventory.

**Regression — negative.** Application without inventory returns `INSUFFICIENT_INVENTORY`.

## F-03 (Medium) — Engine-constant prices

**Evidence.** `soil-amendments.ts:36,45` hard-code 2600 and 1500; charge at :114-117; no price index/supplier.

**Exact fix.** Move prices into the catalog with provenance and read from catalog context in the handler.

**Regression — positive.** A catalog price change flows to the posted charge.

**Regression — negative.** A caller-supplied price is rejected.

## F-04 (Medium) — No misuse penalty

**Evidence.** `soil-amendments.ts:163-176` returns only beneficial factors; extra records past 1.2 uptake are charged with no effect.

**Exact fix.** Add a waste/diminishing-return notice when the stack hits the cap or application is outside a crop window.

**Regression — positive.** A sixth stacked application returns a waste notice and no extra uptake.

**Regression — negative.** A single in-window mycorrhizal application earns the full 1.12 uptake.

## F-05 (Medium) — No proactive expiry alert

**Evidence.** `observe.ts:707` exposes only `amendmentCount`; `observe-alerts.ts` has no amendment kind.

**Exact fix.** Add an `amendment_expiry` alert from `field.amendments[].untilDay` with `enablingTool: 'apply_soil_amendment'`.

**Regression — positive.** A near-expiry 120-day record produces an alert naming the tool.

**Regression — negative.** A field with no records emits no amendment alert.

## F-06 (Medium) — Duplicate application chargeable

**Evidence.** `applySoilAmendment:110-146` appends a new record each call with no dedupe key.

**Exact fix.** Reject a second active same-profile application on the same field/day with `DUPLICATE_APPLICATION`.

**Regression — positive.** First application posts once; second same-day returns `DUPLICATE_APPLICATION` with no posting.

**Regression — negative.** Applying mycorrhizal and seed treatment on the same day still books both.
