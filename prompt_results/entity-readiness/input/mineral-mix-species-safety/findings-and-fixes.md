# Findings and fixes — mineral mixes and species safety

Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## MIN-01 — Copper composition is engine-only
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-nutrition.ts:85-86` (`COPPER_MG_PER_KG_CATTLE_MINERAL` from `FEED_COMPOSITION_CATALOG`); product rows `src/farmbench/catalog/data/products/feed.json:68-99` carry no copper field. (`FEED_COMPOSITION_CATALOG` itself is defined in `src/farmbench/engine/livestock-ration.ts:346-362`.)
- **Why it matters:** The agent can read that cattle mineral is "toxic to sheep" in a note, but the numeric copper content (mg/kg) and the 50 mg/head toxic threshold live only in engine code. It cannot plan a safe dose or compare SKUs from catalog/status output; it only sees the post-hoc `COPPER_RISK` band.
- **Exact fix:** Add `copperMgPerKg` and `speciesScope` to the feed product catalog schema and rows, and have `FEED_COMPOSITION_CATALOG` read them; expose them in the mineral status observation.
- **Positive regression:** Catalog readout for `mineral-mix` shows copper mg/kg and sheep exclusion; `sheep-mineral` shows zero copper.
- **Negative regression:** A product row missing copper data fails catalog validation rather than silently defaulting to 160 mg/kg.
- **Re-verified:** the copper constants are unchanged (`livestock-nutrition.ts:85-98`); `FEED_COMPOSITION_CATALOG` is engine data with `mineral-mix` 160 and `sheep-mineral` 0 (`livestock-ration.ts:346-362`); the catalog rows still have no copper field (`feed.json:68-99`) (source-verified).

## MIN-02 — Non-positive head/kg returns `poisoned: true` with zero withdrawal
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-nutrition.ts:557-568`.
- **Why it matters:** If `head <= 0` or kg is non-positive, the assessment reports poisoned but with zero severity, withdrawal and vet cost, so a caller that ignored the herd size could book a toxicity outcome with no consequence. The feed handler normally supplies a positive head, making this latent.
- **Exact fix:** Return `clean` (or a specific validation error) for non-positive head/kg instead of `poisoned: true` with zero effect.
- **Positive regression:** A valid sheep × cattle-mineral dose yields severity > 0 and 112 withdrawal ticks.
- **Negative regression:** `head = 0` returns no poisoning and no withdrawal.
- **Re-verified:** the `head <= 0 || quantityKg <= 0` branch still returns `{...clean, poisoned: true, warning}` with zero withdrawal/severity/vet (`livestock-nutrition.ts:557-568`) (source-verified).

## MIN-03 — Economics not evidenced
- **Severity: Medium**
- **Evidence class:** source-verified (needs-runtime for the economic claim)
- **Where:** `src/farmbench/catalog/data/products/feed.json:79-82,95-98` (estimate/low); copper constants provisional (`livestock-nutrition.ts:84-98`).
- **Why it matters:** Whether mineral supplementation (and the toxicity penalty) is economically meaningful cannot be shown from provisional coefficients.
- **Exact fix:** Calibrate mineral prices and copper-response coefficients against a cited source, then run a fixed-seed 365-day sheep season.
- **Positive regression:** A calibrated season shows a measurable health/output gain from `sheep-mineral`.
- **Negative regression:** Feeding cattle mineral to sheep produces a net economic loss without a harness fault.
- **Re-verified:** both mineral rows still carry `provenance.confidence: low` (`feed.json:79-82,95-98`); the copper curve is still marked provisional (`livestock-nutrition.ts:72-79`) (source-verified / needs-runtime).

## New findings (enhancement pass)

## NEW-01 (Medium) — The Night copper dose re-applies poisoning without the vet bill posted by the handler

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-tick.ts:1900-1914` (`applyNightlyCopperDose`), `src/farmbench/engine/livestock-nutrition.ts:909-961` (per lot/year/day stamp), `src/farmbench/tools/livestock/registry-livestock.ts:754-773` (the only vet ledger posting).
- **Why it matters:** The handler bills one vet visit when it books a dose, and its stamp suppresses the same day's Night dose. On the next day the stamp key changes, so the Night pass doses again from the still-active mineral lot and `herd.minerals.inventoryKg` - applying health loss, deaths and a fresh withdrawal window with no ledger posting. A sheep herd left on the cattle mineral can therefore be poisoned repeatedly, paying mortality without the vet cost that is supposed to accompany each dose. The tick comment asserts "the minerals handler already bills the visit", which is only true for the first day.
- **Fix:** Have the Night settlement post the vet cost through the same once-keyed ledger entry (thread the ledger into `applyNightlyCopperDose`), or restrict the Night pass to the already-billed stamp and require the handler for every new dose. Use the consumed kg, not the remaining reserve, as the dose quantity.
- **Positive regression:** A second day of exposure posts exactly one additional vet expense keyed by lot/year/day, and a retry in the same day posts nothing.
- **Negative regression:** Switching the herd to `sheep-mineral` clears the exposure, so no further dose, death or withdrawal is stamped.

## Enhancement pass summary

| ID | Disposition | Current evidence |
|---|---|---|
| MIN-01 | Confirmed | `livestock-nutrition.ts:85-98`; `livestock-ration.ts:346-362`; `feed.json:68-99` |
| MIN-02 | Confirmed | `livestock-nutrition.ts:557-568` |
| MIN-03 | Confirmed (needs-runtime) | `feed.json:79-82,95-98`; `livestock-nutrition.ts:72-79` |
| NEW-01 | New (Medium) | `livestock-tick.ts:1900-1914`; `livestock-nutrition.ts:909-961`; `registry-livestock.ts:754-773` |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. All claims source-verified; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).
