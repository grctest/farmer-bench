# Gate 6 — Observable and actionable (strawberry)

Verdict: **Pass (source-derived; not re-probed).**

- `perennialBlockAlerts` (`src/farmbench/engine/perennial-blocks.ts:1638`) emits prune/thin alerts with `expectedWindow`, `nextOpenDay`/`nextOpenYearIndex`, severity (late > 30 days) and an `enablingTool`.
- `perennialBlockView` (1514) publishes age, crop load/target, stand health, disease pressure, care years, next tool, next harvest year, horizon and `bearsWithinHorizon`.
- `get_perennial_profiles` (`src/farmbench/tools/registry/perennial-blocks.ts:555`) discloses the `FAST_BEARING_PERENNIAL_PROVISIONAL` tag before commitment (593-595) plus `inHorizonSaleOutlet: 'sell_perennial_fruit'` (590-591); `get_perennial_status` (612) reports salvage/resale, establishment cost, realizable value and `paybackBeyondHorizon`.
- `sellPerennialFruitLot` re-discloses `provisionalConstantId`/`provisionalHaircutPct`/`provisionalUnhaircutValueCents` in its result (1234-1245).
- Fruit-lot refusals carry explicit codes (`QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`).

Evidence: source-verified.
