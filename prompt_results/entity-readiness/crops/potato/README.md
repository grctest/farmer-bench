# Potato (`potato`) entity-readiness audit

Fresh source-first audit of the one potato field crop ("Potatoes"). This folder replaces the earlier run;
prior reports were used only as leads and every status below was re-derived from current code.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** Identity, catalog, contract gate, blight pressure, cure grade,
  root-storage decay, cellar-condition pricing, crop-scoped harvester, mandatory plow and shared settlement
  are source-live. Remaining gaps: a zoned potato lift still mints a bushel-unit lot that root storage
  refuses (POT-01), the cure is a static number rather than a clock (POT-02), the outlet refusal matrix is
  advisory (POT-03), a generic planter is accepted for planting (POT-04), the co-op delivery path refuses
  root lots (POT-05), and PVY/blackleg are advisory profiles without a grade channel (POT-06).
- **Economic viability: not established.** No fixed-seed 365-day run was executed. The catalog's
  550 cwt/ac x 1,200¢/cwt reference is paper gross, not realised revenue.

## Evidence basis

Source-only audit under the overnight batch rules: no dispatcher probe, no `bun test`, no full check chain,
no live model provider. Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**
or **historical**; nothing claims runtime success. No seed/ruleset/scenario/horizon was exercised; the
described scenario is the default `standard` ruleset, `buildStartingState` opening, 365-day horizon.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 4 |

## Deliverables

| Document | Stage |
|---|---|
| [stage-01-identity-catalog-discovery.md](./stage-01-identity-catalog-discovery.md) | 1. Identity, catalog and discovery |
| [stage-02-site-and-soil.md](./stage-02-site-and-soil.md) | 2. Site and soil |
| [stage-03-nutrition.md](./stage-03-nutrition.md) | 3. Nutrition |
| [stage-04-weather-and-climate.md](./stage-04-weather-and-climate.md) | 4. Weather and climate |
| [stage-05-management-practices.md](./stage-05-management-practices.md) | 5. Management practices |
| [stage-06-planting-calendar.md](./stage-06-planting-calendar.md) | 6. Planting calendar |
| [stage-07-growth-and-monitoring.md](./stage-07-growth-and-monitoring.md) | 7. Growth and monitoring |
| [stage-08-harvest-timing.md](./stage-08-harvest-timing.md) | 8. Harvest timing |
| [stage-09-harvest-execution-and-grading.md](./stage-09-harvest-execution-and-grading.md) | 9. Harvest execution and grading |
| [stage-10-sale-economics.md](./stage-10-sale-economics.md) | 10. Sale economics by grade |
| [stage-11-storage.md](./stage-11-storage.md) | 11. Storage, rot and spoilage-to-price |
| [stage-12-unsellable-output.md](./stage-12-unsellable-output.md) | 12. Unsellable and failed output |
| [stage-13-profit-invariants-repeatability.md](./stage-13-profit-invariants-repeatability.md) | 13. Profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | What was checked, how, and what remains unproven |
