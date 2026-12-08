# Biologicals (`mycorrhizal_inoculant` / `seed_treatment`) entity audit

Single entity: biological seed treatments and inoculants.

- `mycorrhizal_inoculant` — Mycorrhizal inoculant, 2,600¢/acre, uptake 1.12, 120-day window (`src/farmbench/engine/soil-amendments.ts:47-55`; `src/farmbench/catalog/data/products/soil_amendment.json:41-50`).
- `seed_treatment` — Seed-applied biological treatment, 1,500¢/acre, uptake 1.05, 60-day window (`soil-amendments.ts:56-64`; catalog `:51-60`).

## Verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged after re-verification)

- **Technical support: partial.** Both profiles exist, are catalog-priced, apply through a real handler that persists dated records and feeds live agronomy multipliers, and are bounded by stacking caps. Full-coverage inventory lots are consumed (`soil-amendments.ts:279-292`), but partial lots are stranded and charged as cash (NEW-01), the prepaid seed-treatment path can exceed the record cap and trip an invariant (NEW-02), and short persistence windows have no stage-aware benefit accounting.
- **Economic result: not established.** 120-day and 60-day windows can expire before the crop's demand peak; no payback path exists. Not probed at runtime.

**Enhancement pass:** all 5 original findings were re-derived from current source (4 confirmed, 1 invalidated) and 2 new findings were added: **4/0/1/2** confirmed/corrected/invalidated/new. The High `BI-01` "never consumed" claim no longer reproduces; the remaining inventory defect is Medium (`NEW-01`). Runtime was not re-probed.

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
