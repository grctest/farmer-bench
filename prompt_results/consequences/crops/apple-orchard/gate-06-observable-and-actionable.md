# Gate 6 — Observable and actionable (apple)

Verdict: **Pass (source-derived; not re-probed).**

- `perennialBlockAlerts` (`src/farmbench/engine/perennial-blocks.ts:1638`) emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` alerts with `expectedWindow`, `nextOpenDay`/`nextOpenYearIndex`, severity (late > 30 days) and an `enablingTool`.
- `perennialBlockView` (1514) publishes age, crop load, target load, stand health, disease pressure, last prune/thin years, next tool, next harvest year, horizon years and `bearsWithinHorizon`.
- `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:612`) reports salvage/resale, establishment cost, realizable value and `paybackBeyondHorizon` with a warning; `get_perennial_profiles` (555) publishes pre-commitment disclosure including `noMonetizationPath` and `inHorizonSaleOutlet`.
- Fruit-lot refusals carry explicit codes (`QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`).

Evidence: source-verified.
