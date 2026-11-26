# Findings and fixes — `fertilizer-p2o5 / fertilizer-k2o`

Severity-ranked from current `src/`. No Critical finding for these entities: no state corruption, crash or money-mint path found in source. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| Medium | F-01 | No dedicated P/K sufficiency/runoff alert in daily observation |
| Medium | F-02 | P/K runoff thresholds published but P/K over-application is only one of several burn paths; no catalog rate band enforced at order time |
| Low | F-03 | Tool is `fertilise_field`; prompts/prose say `fertilize_field` |
| Low | F-04 | P/K purchase is prepaid with next-morning delivery, not surfaced in application rejection |
| Low | F-05 | Low-confidence provenance; no P/K counterfactual in reference artifact |

## F-01 (Medium) — No dedicated P/K alert

**Evidence.** `src/farmbench/engine/observe.ts#buildObservation:2170` and `observe-alerts.ts` have no P/K alert kind; runoff appears only in observability reads (`observe-views.ts:1734`).

**Exact fix.** Add a `nutrient_status` alert kind in `observe-alerts.ts` sourced from persisted soil P/K vs demand with `enablingTool: 'fertilise_field'`.

**Regression — positive.** Seed a low-P field and assert an observation alert naming `fertilise_field`.

**Regression — negative.** Assert a balanced field emits no P/K alert and the alert slice is unchanged.

## F-02 (Medium) — No catalog rate band at order time

**Evidence.** `registry-work-orders.ts:874-885` validates only finite/positive rate; burn/runoff accrue later in `crop-nutrients.ts:292` and `agronomy-field-weather.ts:278`. No P/K band is published by `nutrient-recommendations.ts` for this path.

**Exact fix.** Publish P₂O₅/K₂O removal-based bands and echo an advisory `acceptedBand` in the order result (or reject above a hard cap), sourced from catalog removal profiles.

**Regression — positive.** A rate inside the band returns no advisory notice.

**Regression — negative.** A 3× rate either rejects or returns an explicit band notice, and settlement shows a burn penalty.

## F-03 (Low) — `fertilise_field` spelling drift

**Evidence.** Canonical registration `field-work.ts:364`; prompts use `fertilize_field`.

**Exact fix.** Keep `fertilise_field`; update citing docs or add a normalizer alias, never a second registration.

**Regression — positive.** `exportToolSchemas()` has exactly one fertilizer tool.

**Regression — negative.** `fertilize_field` yields an explicit unknown-tool code.

## F-04 (Low) — Prepaid purchase vs delivery lead

**Evidence.** `input-market.ts:800-812` debits at order; `deliverDueInputOrders:912` mints inventory next morning.

**Exact fix.** Include `etaTick` in same-day application rejection data with `enablingTool: 'get_input_market'`.

**Regression — positive.** Same-day application returns `INSUFFICIENT_INVENTORY` with ETA hint.

**Regression — negative.** After delivery tick the application succeeds.

## F-05 (Low) — Low-confidence provenance, no counterfactual

**Evidence.** `fertilizer.json` P/K provenance `low`; no P/K lens in `docs/reference/scripted-year-baseline.json`.

**Exact fix.** Add paired careful/control P and K lenses and source-register price anchors.

**Regression — positive.** Fixed-seed lens shows positive marginal P/K value on responsive soil.

**Regression — negative.** Over-application lens shows lower NAV via burn/runoff.
