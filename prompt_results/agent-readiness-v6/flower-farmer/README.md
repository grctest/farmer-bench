# Cut-flower farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/92-flower-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on
2026-12-13. No dispatcher probe was authorized; runtime behavior is **not
re-probed**. Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** The flower enterprise exists
  end-to-end in current source (catalog ids, bunch units, repeat-cut harvest,
  florist grading line, cooler structure and gates, `florist_direct` and
  `flower_cull` channels, cut labour and cooler energy). Catalog prices,
  yields and channel capacity are estimate/low provenance, and no build
  establishes the fixed costs.
- **Economic result: not established.** No fixed-seed season was run.

Note: section 4 of the prompt says the repo has no flower crop id, tool,
unit, cooler or florist channel. That prose is **historical**: current source
contradicts it, and the prompt's own post-remediation notes say AUD-01 is
resolved. This audit follows source.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-establishment.md](02-establishment.md) | 2. Establishment |
| [03-bloom-tending.md](03-bloom-tending.md) | 3. Bloom and tending |
| [04-first-cut.md](04-first-cut.md) | 4. First cut |
| [05-repeat-cuts.md](05-repeat-cuts.md) | 5. Repeat cuts |
| [06-bunch-grading-cooling.md](06-bunch-grading-cooling.md) | 6. Bunch grading and cooling |
| [07-florist-sale.md](07-florist-sale.md) | 7. Florist sale |
| [08-profit-repeatability.md](08-profit-repeatability.md) | 8. Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **Medium FL-01** - flower yield, price, channel capacity and provenance are
  `estimate`/`low` confidence (`lat.md/flowers.md#Catalog identity and units`);
  economic viability cannot be trusted until calibrated.
- **Medium FL-02** - the cooler is mandatory at harvest (the order pauses with
  the stand intact without one), but its 900 c/day base energy is a fixed
  cost the agent must discover before the first cut
  (`infrastructure-assets.ts:387, 667`; `crop-completion.ts:1440-1478`).
- **Low FL-03** - there is no separate flower NAV line (prior FF-05): flower
  value rides the shared inventory and growing-crop buckets
  (`scoring.ts#computeDetailedNav`; `crop-valuation.ts#growingCropValueCents`
  handles repeat-cut stands), which is a presentation choice rather than a
  missing valuation.
- **Resolved, not re-reported:** AUD-02's first half - `floweringHeatGroup`
  now routes both flower ids and `FLOWERING_HEAT_RULES` has entries for them
  (`crop-zones.ts:1790-1792`; `timing-curves.ts:682-695`).
