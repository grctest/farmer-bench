# Biologicals (`mycorrhizal_inoculant` / `seed_treatment`) entity audit

Single entity: biological seed treatments and inoculants.

- `mycorrhizal_inoculant` — Mycorrhizal inoculant, 2,600¢/acre, uptake 1.12, 120-day window (`src/farmbench/engine/soil-amendments.ts:47-55`; `src/farmbench/catalog/data/products/soil_amendment.json:41-50`).
- `seed_treatment` — Seed-applied biological treatment, 1,500¢/acre, uptake 1.05, 60-day window (`soil-amendments.ts:56-64`; catalog `:51-60`).

## Verdict

**Partially functional.**

- **Technical support: partial.** Both profiles exist, are catalog-priced, apply through a real handler that persists dated records and feeds live agronomy multipliers, and are bounded by stacking caps. The purchase→inventory→application link is broken (the apply tool never consumes the purchased lots) and short persistence windows have no stage-aware benefit accounting.
- **Economic result: not established.** 120-day and 60-day windows can expire before the crop's demand peak; no payback path exists. Not probed at runtime.

Fixed setup: seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.

## Deliverables

- [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md)
- [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md)
- [stage-3-application-mechanics.md](stage-3-application-mechanics.md)
- [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md)
- [stage-5-interaction-with-enterprise.md](stage-5-interaction-with-enterprise.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
