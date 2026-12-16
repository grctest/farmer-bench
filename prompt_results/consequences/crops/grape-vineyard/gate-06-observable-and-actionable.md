# Gate 6 — Observable and actionable (grape)

Verdict: **Pass (source-derived; not re-probed).**

- `perennialBlockAlerts` (`src/farmbench/engine/perennial-blocks.ts:1638`) emits prune/thin alerts with `expectedWindow`, `nextOpenDay`/`nextOpenYearIndex`, severity (late > 30 days) and an `enablingTool`.
- `perennialBlockView` (1514) publishes age, crop load/target, stand health, disease pressure, last care years, next tool, next harvest year, horizon and `bearsWithinHorizon`.
- `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:612`) reports salvage/resale, establishment cost, realizable value and `paybackBeyondHorizon` with a warning; `get_perennial_profiles` (555) discloses `noMonetizationPath` and `inHorizonSaleOutlet` before commitment.
- Fruit-lot refusals carry explicit codes (`QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`).

Evidence: source-verified.
