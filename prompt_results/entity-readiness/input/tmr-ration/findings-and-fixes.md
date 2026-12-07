# Findings and fixes — TMR ration

Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## TMR-01 — Label-only TMR is accepted as complete at feed time but scored 0.75 the same night
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:582-631`; `src/farmbench/engine/livestock-ration.ts:255-279`; `src/farmbench/engine/livestock-husbandry.ts:288-295`.
- **Why it matters:** For a bare `tmr-ration` lot, `rationComponents` is `['tmr-ration']`; passing it as `mixedComponents` makes `evaluateRation` return `complete: true`, so the feed action succeeds as if the TMR were component-complete. The nightly pass omits `mixedComponents`, sees the same `['tmr-ration']` fed list and applies the 0.75 substitute multiplier plus a dairy health penalty. The agent is told the feed is complete, then pays a hidden nightly penalty. F-02 is not fully closed.
- **Exact fix:** In `registry-livestock.ts`, only pass `mixedComponents` when `lot.components` is genuinely present (a mixed lot); for a bare label pass `undefined` so the `RATION_INCOMPLETE` path is used consistently at feed time. Alternatively make the `effective.has('tmr-ration')` early return require that the mixed list contains at least one `TMR_COMPONENTS` entry.
- **Positive regression:** Feed a four-component mixed lot and assert feed-time and nightly completeness both equal 1.0.
- **Negative regression:** Feed a bare `tmr-ration` lot and assert the feed action reports `RATION_INCOMPLETE` (not complete) and the nightly multiplier is 0.75.

## TMR-02 — `mixedComponents` is wired only at the feed handler
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** callers `src/farmbench/engine/livestock-husbandry.ts:291`, `src/farmbench/engine/livestock-nutrition.ts:1056`, `src/farmbench/engine/livestock-processing.ts:316`; signature `livestock-ration.ts:210-215`.
- **Why it matters:** The prompt's note says the persisted wagon-mix list is authoritative, but three of four `evaluateRation` call sites never pass it. Any path that receives the `tmr-ration` label (rather than the expanded component list) scores as an incomplete substitute even when a mix exists.
- **Exact fix:** Thread a `mixedComponents` argument from the herd's `feedLot.components`/lot `components` into every `evaluateRation` call, or make `evaluateRation` itself expand a `tmr-ration` feed-lot reference from persisted state.
- **Positive regression:** After feeding a mixed lot, the nightly and processing evaluations both return `complete: true`.
- **Negative regression:** A lot with a missing silage line stays incomplete in every caller.

## TMR-03 — `tmr-ration` is one identity for both a bought and a mixed product
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/products/feed.json:100-115` (`supplier_id: null`, "Made on-farm with mix_tmr", yet 45c/kg base price); same product id used by `mix_tmr` (`tools/registry/inputs.ts:1104`).
- **Why it matters:** A lot made on-farm and a lot bought with cash share `productId: 'tmr-ration'`. The audit brief's premise ("purchased feed product") and the catalog ("on-farm made") disagree, and nothing downstream distinguishes them except the optional `tmrMix`. This lets a bought lot be treated as a mixed ration identity.
- **Exact fix:** Either give the purchased product its own id (e.g. `tmr-ration-bagged`) or reject orders for a product whose `supplier_id` is null and whose note says on-farm-made; keep the mixed output on `tmr-ration`.
- **Positive regression:** `mix_tmr` output carries the mixed identity and `tmrMix`.
- **Negative regression:** Ordering the on-farm-only id is refused with a specific code.

## TMR-04 — Milk fat/protein do not respond to the ration
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/dairy-operations.ts:1046-1080` (`rationBasis: 'volume-only'`), settlement at `:1088-1099`.
- **Why it matters:** The ration changes milk volume but not the fat/protein that set the settlement price, so the economic effect of a better ration is capped at the volume leg.
- **Exact fix:** Add a ration-quality term to `deriveMilkComponents` (or a separate component adjustment) driven by `evaluateRation(...).completeness`, and document the coefficient.
- **Positive regression:** A complete ration raises the settlement multiplier versus an incomplete one at equal volume.
- **Negative regression:** An incomplete TMR cannot raise components above the volume-only baseline.

## TMR-05 — Economics not evidenced
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `catalog/data/products/feed.json:111-114` (estimate/low); no fixed-seed run performed.
- **Why it matters:** Margin of the TMR enterprise cannot be established from provisional prices alone.
- **Exact fix:** Calibrate feed prices and run a fixed-seed 365-day dairy season; record the result.
- **Positive regression:** A calibrated season shows a positive dairy margin.
- **Negative regression:** A drought/high-feed-price seed shows a loss without a harness fault.
