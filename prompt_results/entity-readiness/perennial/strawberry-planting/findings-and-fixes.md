# Findings and fixes — Strawberry planting (`strawberry`)

Full rewrite against current source (HEAD `b170effb`). Open findings re-verified by direct read; resolved items listed at the end. Ranked by severity; every finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/`; **committed-artifact** = dated doc/prior-pack claim; **runtime-probed = none**.

## ST-01 — High — Provisional yield/price is a marker only, with no settlement haircut
**source-verified.** `FAST_BEARING_PERENNIAL_PROVISIONAL` (`perennial-blocks.ts:129-136`) tags strawberry; `harvestBlock` marks the lot `provisional`/`provisionalConstantId` (`:514-527`), but `valueCents` uses the full 14,000 lb × 110¢ band (`:493-512`). The tag is echoed by `sellPerennialFruitLot` (`:637-642`) and `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:499-501`) but changes no cash. **committed-artifact:** register entry at `catalog/source-register.ts:1346,1529` (constantId `perennial-fast-bearing-yield-price`) states the band is a plan estimate pending a sourced variety trial.
**Fix:** Apply an explicit provisional discount or calibration gate in `harvestBlock` (`:510-512`) and expose it in `sellPerennialFruitLot` data; keep the constant id aligned with `catalog/source-register.ts`.
**Positive:** A calibrated variety-trial source row exists and the lot settles at the calibrated band. **Negative:** Before calibration a provisional lot cannot be reported as verified economics; the tag survives into the sale result.

## ST-02 — Medium — Disclosed unit price and booked revenue can disagree
**source-verified.** `sellPerennialFruitLot` computes a rounded unit price (`:590`) but posts `lot.valueCents` (`:598`). For non-divisible strawberry lot values, disclosed price × quantity differs from cash; the single posting itself remains correct.
**Fix:** Derive revenue from `priceCentsPerUnit * lot.quantity` in `sellPerennialFruitLot` (`:590-598`).
**Positive:** Exact division: disclosed × quantity == posted cash. **Negative:** Non-exact division: assert disclosed and posted figures agree.

## ST-03 — Medium — Duplicate harvest rejection code collapsed at the tool boundary
**source-verified.** `harvestBlock` returns `DUPLICATE_LOT` (`:485-488`) but `harvest_perennial_block` remaps it to `PRECONDITION_FAILED` with only a `reason` field (`tools/registry/perennial-blocks.ts:359-371`).
**Fix:** Preserve `DUPLICATE_LOT` in `harvest_perennial_block` (`:359-371`).
**Positive:** Second same-year harvest returns `DUPLICATE_LOT` and mints no new lot. **Negative:** Alias variants cannot bypass the same-year dedupe.

## ST-04 — Medium — Thinning alert never escalates to high severity
**source-verified.** `perennialBlockAlerts` caps thinning severity at `medium` even when >30 days late (`:871`), unlike pruning (`:856`). A strawberry block past day 150 by 30+ days is only `medium`.
**Fix:** Align the thinning branch in `perennialBlockAlerts` (`:863-876`) with the prune rule.
**Positive:** Day 180 with thinning overdue emits `high` `perennial:thin:<fieldId>`. **Negative:** Inside the window (day 120) emits `low`/`medium` with `enablingTool = thin_perennial_fruit`.

## ST-05 — Low — Stale 'age-based salvage' phrase in the design note
**source-verified + committed-artifact.** `removeBlock` has no age term (`:668`) and the tool description says 'no age adjustment' (`tools/registry/perennial-blocks.ts:442`). A stale note in `lat.md/plan-prompts.md` still frames the age-based claim as live.
**Fix:** Update that doc note to the current structure-resale basis. No code change.
**Positive:** Docs describe wear-based salvage only. **Negative:** No age expression in salvage computation.

## Resolved (do not re-report as open)

- **ST-F1** score validated (`:407-418`) and engine clamp (`:453`) — source-verified.
- **ST-F2** tool description corrected (`:442`); `removeBlock:668` credits resale — source-verified.
- **ST-F3** provisional tag carried harvest → sale (`:514-527`, `:637-642`) and profile disclosure (`tools/registry/perennial-blocks.ts:499-501`) — source-verified.
- **ST-F4** `crop_id` alias (`:203`) and owner-hour disclosure (`:89-107`) — source-verified.
- Shared NAV/salvage-basis gap (CH-06 family) remains observable at `scoring.ts:276-298` vs `perennial-blocks.ts:668`; tracked in the cherry entity.
