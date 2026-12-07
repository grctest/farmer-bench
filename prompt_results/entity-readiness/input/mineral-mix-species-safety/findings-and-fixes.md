# Findings and fixes — mineral mixes and species safety

Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## MIN-01 — Copper composition is engine-only
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-nutrition.ts:85-86` (`COPPER_MG_PER_KG_CATTLE_MINERAL` from `FEED_COMPOSITION_CATALOG`); product rows `catalog/data/products/feed.json:68-99` carry no copper field.
- **Why it matters:** The agent can read that cattle mineral is "toxic to sheep" in a note, but the numeric copper content (mg/kg) and the 50 mg/head toxic threshold live only in engine code. It cannot plan a safe dose or compare SKUs from catalog/status output; it only sees the post-hoc `COPPER_RISK` band.
- **Exact fix:** Add `copperMgPerKg` and `speciesScope` to the feed product catalog schema and rows, and have `FEED_COMPOSITION_CATALOG` read them; expose them in the mineral status observation.
- **Positive regression:** Catalog readout for `mineral-mix` shows copper mg/kg and sheep exclusion; `sheep-mineral` shows zero copper.
- **Negative regression:** A product row missing copper data fails catalog validation rather than silently defaulting to 160 mg/kg.

## MIN-02 — Non-positive head/kg returns `poisoned: true` with zero withdrawal
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-nutrition.ts:557-568`.
- **Why it matters:** If `head <= 0` or kg is non-positive, the assessment reports poisoned but with zero severity, withdrawal and vet cost, so a caller that ignored the herd size could book a toxicity outcome with no consequence. The feed handler normally supplies a positive head, making this latent.
- **Exact fix:** Return `clean` (or a specific validation error) for non-positive head/kg instead of `poisoned: true` with zero effect.
- **Positive regression:** A valid sheep × cattle-mineral dose yields severity > 0 and 112 withdrawal ticks.
- **Negative regression:** `head = 0` returns no poisoning and no withdrawal.

## MIN-03 — Economics not evidenced
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `catalog/data/products/feed.json:79-82,95-98` (estimate/low); copper constants provisional (`livestock-nutrition.ts:84-98`).
- **Why it matters:** Whether mineral supplementation (and the toxicity penalty) is economically meaningful cannot be shown from provisional coefficients.
- **Exact fix:** Calibrate mineral prices and copper-response coefficients against a cited source, then run a fixed-seed 365-day sheep season.
- **Positive regression:** A calibrated season shows a measurable health/output gain from `sheep-mineral`.
- **Negative regression:** Feeding cattle mineral to sheep produces a net economic loss without a harness fault.
