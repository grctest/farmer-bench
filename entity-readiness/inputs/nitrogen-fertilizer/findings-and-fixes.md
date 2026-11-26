# Findings and fixes — `fertilizer-n`

Severity-ranked from current `src/` only. No Critical finding: no state corruption, harness crash or money-mint path found in source for this entity. Runtime is not re-probed.

| Sev | ID | Finding |
|---|---|---|
| Medium | F-01 | No dedicated N deficiency/burn/leach alert in daily observation |
| Medium | F-02 | Small-grain N rate is advisory-only (engine band echoed, not enforced) |
| Low | F-03 | Tool is spelled `fertilise_field`; prompts/catalog prose say `fertilize_field` |
| Low | F-04 | Purchase is prepaid at order time; inventory arrives next morning (lead time not surfaced as an alert) |
| Low | F-05 | `fertilizer-n` provenance is low-confidence estimate with no entity-specific counterfactual |

## F-01 (Medium) — No dedicated N alert in daily observation

**Evidence.** `src/farmbench/engine/observe.ts#buildObservation:2170` and `src/farmbench/engine/observe-alerts.ts` emit no nitrogen-deficiency/burn/leach alert kind; the only N feedback is in status reads and order `warnings`.

**Exact fix.** Add an `nutrient_status` alert kind in `observe-alerts.ts` sourced from `field.soil.nitrogenKgHa` vs `cropUptakeShapes` demand with `enablingTool: 'fertilise_field'`, and feed it through `buildObservation`.

**Regression — positive.** Seed a low-N corn stand and assert the observation includes an N alert naming `fertilise_field`.

**Regression — negative.** Assert a sufficiency-balanced field emits no N alert and the alert slice is byte-identical for that field.

## F-02 (Medium) — Small-grain N rate advisory only

**Evidence.** `src/farmbench/tools/registry-work-orders.ts:1062-1083` computes `smallGrainIgnoredArgs` and only echoes the engine band when caller rate differs; the caller rate still settles (`crop-operations.ts:259`), with burn accruing later.

**Exact fix.** Either enforce the catalog band at order creation with a `RATE_OUT_OF_BAND` code and `acceptedBand` in data, or rename the field to `engineBandNotice` so the advisory nature is unambiguous.

**Regression — positive.** Order a small-grain N rate inside the band and assert no notice.

**Regression — negative.** Order 3× the band and assert either a rejection or an explicit advisory notice carrying the band.

## F-03 (Low) — `fertilise_field` spelling drift

**Evidence.** Registration is `src/farmbench/tools/registry/field-work.ts:364` (`fertilise_field`); prompt/prose uses `fertilize_field`. Dispatcher requires exact registered names.

**Exact fix.** Keep the canonical name `fertilise_field` (changing it breaks callers); update docs/prompts to cite it, or register an alias through the existing alias normalizer, not a second tool.

**Regression — positive.** `exportToolSchemas()` lists exactly one fertilizer tool named `fertilise_field`.

**Regression — negative.** Invoking `fertilize_field` yields an explicit unknown-tool code, never a silent no-op.

## F-04 (Low) — Prepaid purchase vs next-morning delivery

**Evidence.** `placeInputOrder` debits `cash` at order time (`input-market.ts:800-812`) but mints inventory in `deliverDueInputOrders:912`; a next-morning order cannot be applied on the same day.

**Exact fix.** Surface `etaTick`/`dueDay` in `apply_fertilizer` rejection data when inventory is pending, with `enablingTool: 'get_input_market'`.

**Regression — positive.** Order N in the morning and assert `fertilise_field` on the same day returns `INSUFFICIENT_INVENTORY` with an ETA hint.

**Regression — negative.** After the delivery tick, assert the same call succeeds.

## F-05 (Low) — Low-confidence provenance and no N counterfactual

**Evidence.** `fertilizer.json#fertilizer-n` provenance confidence `low`; `docs/reference/scripted-year-baseline.json` contains no `fertilizer-n`-specific lens.

**Exact fix.** Add a paired careful/control N lens in the scripted harness and a source register entry with a calibrated price anchor.

**Regression — positive.** A fixed-seed lens shows positive N marginal value on a responsive corn field.

**Regression — negative.** An over-application lens shows lower NAV, proving the burn/leach path is priced.
